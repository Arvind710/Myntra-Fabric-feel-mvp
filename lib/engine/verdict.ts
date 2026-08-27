/**
 * Stage 4 — rank, cap at two, and say it.
 *
 * **The hard cap is two claims.** That is `architectureplan.md` P5 made
 * structural: the architecture has to make it *impossible* to ship a fragment
 * pile, so the cap lives here, in the only function that can produce a sentence,
 * rather than in a component that could be edited under deadline.
 *
 * Every word this module can emit is comparative, never evaluative, and
 * relative, never absolute (`edgecase.md` §6.1). There is no code path to
 * "better", "premium" or "220 GSM" because those strings do not exist in the
 * vocabulary below — eval E2 §4.3 asserts it over every sentence the catalogue
 * can produce, but the real guarantee is that they were never written down.
 */

import { CAUTION_THRESHOLDS } from "@/lib/config";
import type { Confidence, Provenance } from "@/data/types";
import { atLeastMedium, minConfidence } from "./eligibility";
import {
  capitalise,
  formatFraction,
  formatMultiple,
  formatPercent,
} from "./language";
import type { AnchorCandidate, AxisDelta, Claim, ClaimSource, ColourDelta } from "./types";

export type VerdictShape = "contrast" | "similar" | "caution" | "colour-only";

export interface Verdict {
  shape: VerdictShape;
  claims: Claim[];
  sentence: string;
  axesUsed: ClaimSource[];
  confidence: Confidence | null;
}


/**
 * Where a row's number came from, in the shopper's language. Tier 2 carries one
 * of these per evidence row, because a prediction presented as a measurement is
 * the one dishonesty this feature cannot afford (`problemstatement.md` §11.5).
 */
const PROVENANCE_PHRASE: Record<Provenance, string> = {
  catalogue: "from the product's own listing",
  predicted: "predicted from composition and construction",
  "review-inferred": "inferred from what reviewers say",
};

/* ------------------------------------------------------------------ *
 * Claims — one axis, in words
 * ------------------------------------------------------------------ */

/**
 * Exported for Tier 2 (`architectureplan.md` §8.2). The sheet shows up to three
 * axes, including ones the sentence dropped, and each needs the same words the
 * sentence would have used — so the words come from here rather than being
 * written a second time in a component where they could drift.
 */
export function axisClaim(delta: AxisDelta): Claim | null {
  const more = delta.direction === "more";
  let comparative: string;
  let qualitative: string;
  let noun: string | undefined;
  let join: Claim["join"] = "and";

  switch (delta.axis) {
    case "weight":
      qualitative = more ? "heavier" : "lighter";
      comparative = `${formatPercent(delta.magnitude)} ${qualitative}`;
      break;
    case "thickness":
      qualitative = more ? "thicker" : "thinner";
      comparative = `${formatPercent(delta.magnitude)} ${qualitative}`;
      break;
    case "stretch": {
      qualitative = more ? "stretchier" : "more rigid";
      comparative = qualitative;
      // "twice the stretch" is a noun phrase; it joins with "with", which is how
      // `architectureplan.md` §7.4 writes the sentence.
      const fraction = more ? null : formatFraction(delta.magnitude);
      noun = more
        ? `${formatMultiple(delta.magnitude)} the stretch`
        : fraction
          ? `${fraction} the stretch`
          : undefined;
      if (noun) join = "with";
      break;
    }
    case "opacity":
      // Never "sheerer" — "more see-through" is the words a shopper uses, and it
      // stays descriptive rather than tipping into a judgment (`edgecase.md` §6.2).
      qualitative = more ? "more opaque" : "more see-through";
      comparative = qualitative;
      break;
    case "structure":
      qualitative = more ? "stiffer" : "softer";
      comparative = qualitative;
      break;
    case "surface":
      // The axis runs 1–5 towards smooth, so "more" is smoother.
      qualitative = more ? "smoother" : "more textured";
      comparative = qualitative;
      break;
    default:
      return null;
  }

  return {
    source: delta.axis,
    comparative,
    qualitative,
    noun,
    join,
    score: delta.score,
    confidence: delta.confidence,
    provenance: delta.provenance,
    evidence: PROVENANCE_PHRASE[delta.provenance],
  };
}

/** "a touch deeper and cooler", or "in green rather than navy blue". */
export function colourPhrase(colour: ColourDelta): string {
  if (colour.mode === "family") {
    return `in ${colour.viewedLabel.toLowerCase()} rather than ${colour.anchorLabel.toLowerCase()}`;
  }
  const words = [...colour.toneWords];
  const hedge = words[0] === "a touch" ? words.shift() : null;
  const phrase = words.join(" and ");
  return hedge ? `${hedge} ${phrase}` : phrase;
}

function colourClaim(colour: ColourDelta): Claim {
  const phrase = colourPhrase(colour);
  return {
    source: "colour",
    comparative: phrase,
    qualitative: phrase,
    // A colour phrase is already a full clause; "and in green rather than navy"
    // reads worse than a bare comma.
    join: colour.mode === "family" ? "bare" : "and",
    score: colour.score,
    confidence: colour.confidence,
    provenance: colour.provenance,
    evidence: PROVENANCE_PHRASE[colour.provenance],
  };
}

/* ------------------------------------------------------------------ *
 * Shape
 * ------------------------------------------------------------------ */

/**
 * A caution is a delta that crosses a **category concern threshold**, not merely
 * the legibility floor: a tee losing 15 points of opacity is the difference
 * between "fine" and "I can see my skin through it".
 *
 * Scoped by salience rather than by a second list of garment types — an axis the
 * category does not turn on cannot raise a caution about it. Jeans carry opacity
 * at 0.2, so "more see-through jeans" is unreachable; a tee carries it at 1.0.
 */
function isCaution(delta: AxisDelta): boolean {
  if (delta.salience < 0.5) return false;
  if (delta.axis === "opacity") return delta.magnitude <= -CAUTION_THRESHOLDS.opacityDropPoints;
  if (delta.axis === "thickness")
    return delta.magnitude <= -CAUTION_THRESHOLDS.thicknessDropPercent;
  return false;
}

/**
 * Lighter *and* thicker is physically possible — a lofty open knit — but it
 * reads as a contradiction unless both halves are certain, so at anything below
 * `high` the weaker claim is dropped and the stronger one stands alone
 * (`edgecase.md` §6.3).
 */
function contradicts(a: Claim, b: Claim, deltas: AxisDelta[]): boolean {
  const find = (source: ClaimSource) => deltas.find((delta) => delta.axis === source);
  const first = find(a.source);
  const second = find(b.source);
  if (!first || !second) return false;
  const pair = new Set([first.axis, second.axis]);
  if (!(pair.has("weight") && pair.has("thickness"))) return false;
  return first.direction !== second.direction;
}

export function buildVerdict(
  anchor: AnchorCandidate,
  deltas: AxisDelta[],
  colour: ColourDelta | null,
): Verdict {
  const speakable = deltas.filter(
    (delta) => atLeastMedium(delta.confidence) && delta.clearsFloor && !delta.exceedsCeiling,
  );

  /* ---- Caution: the delicate one (`edgecase.md` §6.2) ---- */
  const cautions = speakable.filter(isCaution).sort((a, b) => b.score - a.score);
  if (cautions.length) {
    const claims = cautions
      .slice(0, 2)
      .map(axisClaim)
      .filter((claim): claim is Claim => claim !== null);
    const words = claims.map((claim) => claim.qualitative).join(" and ");
    return {
      shape: "caution",
      claims,
      // No number here on purpose. "Noticeably 25% thinner" is not English, and
      // a caution is a heads-up rather than a measurement.
      sentence: `Noticeably ${words} than ${anchor.phrase}.`,
      axesUsed: claims.map((claim) => claim.source),
      confidence: weakest(claims),
    };
  }

  /* ---- Contrast ---- */
  const fabric = [...speakable]
    .sort((a, b) => b.score - a.score || a.axis.localeCompare(b.axis))
    .map(axisClaim)
    .filter((claim): claim is Claim => claim !== null);
  /*
   * **Colour carries a sentence only in `tonal` mode** — the same colour, some
   * shades apart. Settled 27 Aug.
   *
   * The `family` case ("in green rather than navy blue") is true, legible and
   * useless: it is the one difference the photograph already shows, so a claim
   * slot spent on it is spent on nothing. That is an R4 failure by the sweep's
   * own rubric — a fragment — and shipping fragments is the failure mode this
   * project exists to avoid (`evals.md` §5.2).
   *
   * What a photo *cannot* show is tone. "A touch deeper and cooler than the pair
   * you own" is information; "green, not navy" is not. So the mode decides.
   *
   * The swatch pair and the tone words still render in Tier 2 (`liveColour()` in
   * lib/tier2.ts, which is deliberately not gated on mode) — they cost no claim
   * slot there and they confirm what the eye already suspects.
   */
  const colourLive =
    colour && colour.clearsFloor && colour.mode === "tonal" ? colourClaim(colour) : null;

  if (fabric.length) {
    const lead = fabric[0];
    const runners = [...fabric.slice(1), ...(colourLive ? [colourLive] : [])].sort(
      (a, b) => b.score - a.score,
    );
    let second: Claim | null = runners[0] ?? null;
    if (second && contradicts(lead, second, deltas)) {
      const bothCertain =
        lead.confidence === "high" && second.confidence === "high";
      if (!bothCertain) second = null;
    }
    const claims = second ? [lead, second] : [lead];
    return {
      shape: "contrast",
      claims,
      sentence: `${capitalise(lead.comparative)} than ${anchor.phrase}${tail(second)}.`,
      axesUsed: claims.map((claim) => claim.source),
      confidence: weakest(claims),
    };
  }

  /* ---- Colour only: same cloth, different colour (`edgecase.md` §5) ---- */
  if (colourLive) {
    return {
      shape: "colour-only",
      claims: [colourLive],
      // "Same cloth" is earned: every fabric axis came in below its legibility
      // floor, which is the honest reading of a colourway.
      sentence: `Same cloth as ${anchor.phrase}, ${colourLive.comparative}.`,
      axesUsed: ["colour"],
      confidence: colourLive.confidence,
    };
  }

  /* ---- Near-identical — a success state, not a fallback (`context.md` §3) ---- */
  return {
    shape: "similar",
    claims: [],
    sentence: `Almost exactly like ${anchor.phrase}.`,
    axesUsed: [],
    confidence: null,
  };
}

/**
 * The claims as one phrase, with no anchor attached — "25% lighter, with twice
 * the stretch". Tier 2's prose restates the verdict the way the size sheet
 * restates its recommendation, and it has to restate it in the *same* words, so
 * it composes from here rather than being written a second time.
 */
export function claimsPhrase(claims: Claim[]): string {
  if (!claims.length) return "";
  return `${claims[0].comparative}${tail(claims[1] ?? null)}`;
}

function tail(second: Claim | null): string {
  if (!second) return "";
  if (second.noun && second.join === "with") return `, with ${second.noun}`;
  if (second.join === "bare") return `, ${second.comparative}`;
  return `, and ${second.comparative}`;
}

function weakest(claims: Claim[]): Confidence | null {
  if (!claims.length) return null;
  return claims.reduce<Confidence>(
    (acc, claim) => minConfidence(acc, claim.confidence),
    "high",
  );
}
