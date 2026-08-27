/**
 * What Tier 2 says, worked out before anything renders it.
 *
 * The explainer sheet mirrors Myntra's size-recommendation sheet element for
 * element (`architectureplan.md` §8.2, `reference-capture.md` §23): an opening
 * pill, a prose paragraph, evidence rows, and — the one thing we add inside that
 * frame — a diverging bar chart with zero at the garment the shopper owns.
 *
 * All of it is derived here rather than in the component, for the same reason
 * the engine is pure: this is generated English in front of leadership, and it
 * needs to be testable without a browser. `tests/unit/tier2.test.ts` runs the
 * content rules over every paragraph this file can produce, across the whole
 * catalogue, exactly as eval E2 does over the sentence.
 *
 * Nothing here imports React, and nothing here decides *whether* to render —
 * that is the engine's job, and it has already made the call.
 */

import { BAR_FULL_SCALE, MEMORY_HORIZON_MONTHS } from "@/lib/config";
import { axisClaim, claimsPhrase, colourPhrase } from "@/lib/engine/verdict";
import { capitalise, shortBrand, shortName, TYPE_NOUN } from "@/lib/engine/language";
import type {
  AxisDelta,
  Claim,
  ClaimSource,
  ColourDelta,
  EngineResult,
} from "@/lib/engine/types";
import { atLeastMedium } from "@/lib/engine/eligibility";
import type { AxisId, Product } from "@/data/types";

/**
 * Three rows, and **colour counts as one of them**
 * (`architectureplan.md` §8.2, `context.md` §2.1).
 *
 * That is the reading the worked example in §8.2 forces: it draws two bars —
 * weight and stretch — and then a colour row, and calls the whole thing three.
 * Colour is not a bar (ΔE has no direction a shopper would recognise) but it is
 * a row, it occupies the same vertical band, and it is the row a fourth entry
 * would push off the bottom.
 *
 * So when colour is live the fabric axes get two slots, not three, and the chart
 * and the evidence list show the *same* rows. A chart and a list that disagree
 * about what was compared is the kind of small incoherence that makes a room
 * stop trusting the whole screen.
 */
export const MAX_ROWS = 3;

/** Row headings. Sentence case — Myntra's sheet uses "Garment Type", not caps. */
export const AXIS_LABEL: Record<AxisId, string> = {
  weight: "Weight",
  thickness: "Thickness",
  stretch: "Stretch",
  opacity: "Opacity",
  structure: "Structure",
  surface: "Surface",
};

/**
 * The two ends of each axis, in the shopper's words.
 *
 * These are the *poles*, not the claim: a bar row says "lighter ◀ ▶ heavier" and
 * fills towards one of them. The claim words themselves come from the engine
 * (`axisClaim`), so a pole and a sentence can never disagree about which
 * direction is which.
 */
export const AXIS_POLES: Record<AxisId, { less: string; more: string }> = {
  weight: { less: "lighter", more: "heavier" },
  thickness: { less: "thinner", more: "thicker" },
  stretch: { less: "more rigid", more: "stretchier" },
  opacity: { less: "more see-through", more: "more opaque" },
  structure: { less: "softer", more: "stiffer" },
  // The axis runs towards smooth, so "more" is smoother.
  surface: { less: "more textured", more: "smoother" },
};

/* ------------------------------------------------------------------ *
 * The opening pill
 * ------------------------------------------------------------------ */

export interface SentenceParts {
  /** Goes in the lavender pill: "25% lighter", "Same cloth", "Noticeably thinner". */
  pill: string;
  /** The rest of the sentence, beginning with its connector. */
  rest: string;
}

/**
 * `Size XS` **is recommended for you.** — Myntra's sheet opens with the answer
 * in a filled pill and the rest of the sentence running on beside it, and Tier 2
 * copies that (`reference-capture.md` §23).
 *
 * The split is at the connector, which is the only word every verdict shape
 * shares: *than* for a contrast or a caution, *as* for a colourway, *like* for a
 * near-identical pair. Splitting on the connector rather than on the claim means
 * a new shape gets the treatment for free, and a sentence with no connector at
 * all falls back to the whole thing in the pill rather than to a wrong guess.
 */
export function sentenceParts(sentence: string): SentenceParts {
  const connectors = [" than ", " as ", " like "];
  let cut = -1;
  for (const connector of connectors) {
    const at = sentence.indexOf(connector);
    if (at !== -1 && (cut === -1 || at < cut)) cut = at;
  }
  if (cut === -1) return { pill: sentence.replace(/\.$/, ""), rest: "" };
  return { pill: sentence.slice(0, cut), rest: sentence.slice(cut + 1) };
}

/* ------------------------------------------------------------------ *
 * Tier 1's line
 * ------------------------------------------------------------------ */

/**
 * What Tier 1 prints — **the two-line form** (`edgecase.md` §6.4).
 *
 * > *Tier 1 wraps to a maximum of two lines, then truncates the anchor phrase,
 * > never the verdict. If it cannot fit, the axis with the weaker score is
 * > dropped and the sentence regenerates.*
 *
 * Both moves are made here, unconditionally rather than on overflow. Measuring
 * the four shapes in a browser settled it: with the full anchor phrase the card
 * runs to three lines on every garment and four on an SE, and keeping the second
 * claim still overflows on three of four shapes. A cascade that fires almost
 * every time is a constant wearing a condition.
 *
 * So the anchor collapses to its possessive short form — *"your Levis 511
 * jeans"*, which is how `architectureplan.md` §8.1 draws this line and how
 * `problemstatement.md` writes its headline example — and only the lead claim
 * survives. **The verdict clause is never touched**, which is §6.4's one
 * inviolable half.
 *
 * The second claim is not lost. It is in `result.sentence`, which Tier 2 opens
 * with, and it is a bar and an evidence row inside the sheet. Tier 1 is the
 * answer; the sheet is the working. That is the split Myntra already uses —
 * `We Suggest Size XS` up top, the reasoning behind `Why XS for me?` — and
 * matching its *shape* is what makes the parallel land without narration.
 *
 * States with no anchor — `OWNED`, both invitations, silence — pass through
 * unchanged. They are already short and there is nothing to collapse.
 */
export function headline(result: EngineResult): string | null {
  const { sentence, anchor, claims, state } = result;
  if (!sentence || !anchor) return sentence;

  const short = `your ${shortName(anchor.product)}`;
  if (state === "VERDICT_SIMILAR" || !claims.length) {
    return `Almost exactly like ${short}.`;
  }
  if (state === "VERDICT_CAUTION") {
    return `Noticeably ${claims[0].qualitative} than ${short}.`;
  }
  if (colourOnly(result)) {
    // Colour-only is already a single claim, and the claim *is* the content.
    return `Same cloth as ${short}, ${claims[0].comparative}.`;
  }
  return `${capitalise(claims[0].comparative)} than ${short}.`;
}

/**
 * The **wishlist variant** — one line and no more (`architectureplan.md` §8.3).
 *
 * The wishlist card is half a phone wide. Tier 1's collapsed form already runs
 * to three lines in that column, so this is a third shape rather than a smaller
 * rendering of the second one: the same verdict clause, which §6.4 says is
 * never touched, against an anchor named by **brand alone**.
 *
 * *"20% lighter than your Levis."* — twenty-eight characters, and the brand is
 * the half of the anchor phrase a shopper recognises fastest in their own
 * wishlist, where they already know which pair they mean.
 *
 * §8.3's reason for the line at all is worth keeping in view: it exists *to
 * carry the unresolved doubt forward, not to re-litigate the decision in a
 * list*. Hence no chart, no switcher, no pill and nothing to open.
 *
 * **Returns `null` for every state that is not a verdict**, and that null is the
 * whole of `edgecase.md` §8.2. Silence stays silent, and an invitation never
 * appears in a list — the invitation is a request to go and do something, and
 * the place to make it is the PDP where the attention already is.
 */
export function wishlistLine(result: EngineResult): string | null {
  const { state, anchor, claims, sentence } = result;
  // Owning it is a fact about the wardrobe, not an invitation or a prediction,
  // and it is already short enough to print as it stands.
  if (state === "OWNED") return sentence;
  if (!state.startsWith("VERDICT_") || !anchor) return null;

  const short = `your ${shortBrand(anchor.product.brand)}`;
  if (state === "VERDICT_SIMILAR" || !claims.length) {
    return `Almost exactly like ${short}.`;
  }
  if (state === "VERDICT_CAUTION") {
    return `Noticeably ${claims[0].qualitative} than ${short}.`;
  }
  if (colourOnly(result)) {
    return `Same cloth as ${short}, ${claims[0].comparative}.`;
  }
  return `${capitalise(claims[0].comparative)} than ${short}.`;
}

/* ------------------------------------------------------------------ *
 * The chart
 * ------------------------------------------------------------------ */

export interface BarRow {
  axis: AxisId;
  label: string;
  poles: { less: string; more: string };
  /** Which pole the bar fills towards. `same` never reaches here. */
  towards: "less" | "more";
  /** 0–1 of the half-track. Fixed global scale — see `BAR_FULL_SCALE`. */
  fraction: number;
  /** True when the delta is past the top of the drawn range and clamped. */
  clamped: boolean;
  /** The words the sentence would use for this axis: "25% lighter". */
  comparative: string;
}

/**
 * The axes worth drawing: speakable, past the legibility floor, best first.
 *
 * Deliberately not "every comparable axis". A row at zero says *"we looked and
 * there was nothing here"*, which is true but is also four-fifths of the chart
 * on most garments — the prose carries that fact in one clause instead.
 */
export function speakableDeltas(result: EngineResult): AxisDelta[] {
  return result.deltas
    .filter(
      (delta) =>
        atLeastMedium(delta.confidence) && delta.clearsFloor && !delta.exceedsCeiling,
    )
    .sort((a, b) => b.score - a.score || a.axis.localeCompare(b.axis));
}

/** Comparable, speakable, and below the floor — what did *not* change. */
export function quietDeltas(result: EngineResult): AxisDelta[] {
  return result.deltas.filter(
    (delta) =>
      atLeastMedium(delta.confidence) && !delta.clearsFloor && !delta.exceedsCeiling,
  );
}

/** How many of the three rows are left for fabric once colour has taken its. */
export function fabricRowCount(result: EngineResult): number {
  return MAX_ROWS - (liveColour(result) ? 1 : 0);
}

export function barRows(result: EngineResult): BarRow[] {
  return speakableDeltas(result)
    .slice(0, fabricRowCount(result))
    .map((delta) => {
      const claim = axisClaim(delta);
      const raw = delta.normalised / BAR_FULL_SCALE;
      return {
        axis: delta.axis,
        label: AXIS_LABEL[delta.axis],
        poles: AXIS_POLES[delta.axis],
        towards: delta.direction === "more" ? "more" : "less",
        fraction: Math.min(raw, 1),
        clamped: raw > 1,
        comparative: claim ? claim.comparative : AXIS_POLES[delta.axis].more,
      };
    });
}

/* ------------------------------------------------------------------ *
 * The evidence rows
 * ------------------------------------------------------------------ */

export interface EvidenceRow {
  source: ClaimSource;
  title: string;
  /** "Predicted from composition and construction — 25% lighter." */
  body: string;
}

/**
 * One row per axis on the chart, plus colour whenever colour is live.
 *
 * Colour earns its slot even when it never reached the sentence: it is the axis
 * the shopper thinks they can already see, and a photo lies about tone. That is
 * exactly the shape of §8.2's worked example, where Weight and Stretch carry the
 * sentence and Colour appears only here.
 */
export function evidenceRows(result: EngineResult, viewed: Product): EvidenceRow[] {
  const anchor = result.anchor?.product ?? null;
  const rows: EvidenceRow[] = speakableDeltas(result)
    .slice(0, fabricRowCount(result))
    .map((delta) => axisClaim(delta))
    .filter((claim): claim is Claim => claim !== null)
    .map((claim) => ({
      source: claim.source,
      title: AXIS_LABEL[claim.source as AxisId],
      body:
        (claim.source === "stretch" && anchor && elastaneRow(viewed, anchor, result)) ||
        `${capitalise(claim.comparative)} — ${claim.evidence}.`,
    }));

  const colour = liveColour(result);
  if (colour) {
    rows.push({
      source: "colour",
      title: "Colour",
      /*
       * A tonal row names the garment it is measured against, like every other
       * row does — "A shade deeper than your Levis 511 jeans."
       *
       * A family row cannot: its phrase is already a complete clause naming both
       * colours ("in green rather than navy blue"), and hanging "than your HRX
       * tee" off the end of it produces nonsense. It states the two colours and
       * stops — which is all it has ever had to say, and is exactly the row
       * Arvind flagged as uninformative. Left as it was, pending his call.
       */
      body:
        colour.mode === "tonal" && anchor
          ? `${capitalise(colourSentence(colour))} than your ${shortName(anchor)}.`
          : `${capitalise(colour.viewedLabel)} against ${colour.anchorLabel.toLowerCase()} — from the listing's own swatch.`,
    });
  }

  return rows;
}

/** `3% Elastane` and friends — the one hand-adjacent number Myntra publishes. */
const ELASTANE = /(\d+(?:\.\d+)?)\s*%\s*(elastane|spandex|lycra)/i;

/**
 * *"3% elastane vs 1% in your Levi's"* — `architectureplan.md` §8.2 writes the
 * stretch row that way, and it is the one row that can be written from Myntra's
 * live payload rather than from a prediction.
 *
 * That is worth more than it looks. Every other evidence row has to say
 * *predicted*, because fibre percentages are all the catalogue holds
 * (`reference-capture.md` §6). This row is the exception, so it is the row that
 * shows what the whole feature looks like once the prediction layer exists —
 * and it costs one regex over a string Myntra already publishes.
 *
 * Returns `null` when either listing does not name an elastic fibre, and the
 * caller falls back to the provenance phrase.
 */
export function elastaneRow(
  viewed: Product,
  anchor: Product,
  result: EngineResult,
): string | null {
  const here = viewed.fabric.composition.match(ELASTANE);
  const there = anchor.fabric.composition.match(ELASTANE);
  if (!here || !there) return null;
  const name = result.anchor ? shortName(anchor) : "the one you own";
  return `${here[1]}% ${here[2].toLowerCase()} against ${there[1]}% in your ${name}.`;
}

/** Colour, when there is an honest swatch to draw and a difference to name. */
export function liveColour(result: EngineResult): ColourDelta | null {
  const colour = result.colour;
  if (!colour || colour.excluded || !colour.clearsFloor) return null;
  return colour;
}

/**
 * The swatch pair is **never shown alone** (`edgecase.md` §11) — these are the
 * words that carry it, and they are what a projector and a colour-blind viewer
 * are left with.
 */
export function colourSentence(colour: ColourDelta): string {
  // One wording, one place. The sheet and the sentence cannot drift apart.
  return colourPhrase(colour);
}

/* ------------------------------------------------------------------ *
 * The prose paragraph
 * ------------------------------------------------------------------ */

/** A run of the paragraph. `bold` marks the terms Myntra's own sheet bolds. */
export interface Segment {
  text: string;
  bold?: boolean;
}

/**
 * An English list, capped. Past four names the sentence stops being read and
 * starts being skipped — and the tail of a quiet-axis list is by definition the
 * least interesting end of it.
 */
const LIST_CAP = 4;

function list(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  if (items.length > LIST_CAP) {
    const rest = items.length - LIST_CAP;
    return `${items.slice(0, LIST_CAP).join(", ")} and ${rest} more`;
  }
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/**
 * *"Based on your past purchases of **Tshirts**, specifically brands like
 * **HRX** …"* — Myntra's paragraph restates the recommendation in full prose and
 * bolds the evidence inside it. Tier 2's does the same job with the same
 * furniture (`reference-capture.md` §23).
 *
 * Two sentences at most, and the second one is the interesting one: it names the
 * axes that came in **below** the legibility floor. Saying what did not change
 * is what separates a comparison from a marketing line, and it is free — the
 * engine already computed those deltas and threw them away.
 */
export function prose(result: EngineResult, viewed: Product): Segment[] {
  if (!result.anchor) return [];
  const anchor = result.anchor;
  const subject = subjectOf(viewed);
  const segments: Segment[] = [{ text: "Based on " }, { text: anchor.phrase, bold: true }];

  if (result.state === "VERDICT_CAUTION") {
    segments.push(
      { text: `, which you kept, ${subject} is noticeably ` },
      { text: claimsPhrase(result.claims), bold: true },
      { text: " — enough that it will not feel like the one you own." },
    );
  } else if (colourOnly(result)) {
    // "this tee is in green rather than navy blue" is not a sentence anyone
    // would say. The colour-only shape is *"same cloth, different colour"*, and
    // the prose has to carry the first half of that or the second half dangles.
    segments.push(
      { text: `, which you kept, ${subject} is the same cloth, ` },
      { text: claimsPhrase(result.claims), bold: true },
      { text: "." },
    );
  } else if (result.claims.length) {
    segments.push(
      { text: `, which you kept, ${subject} is ` },
      { text: claimsPhrase(result.claims), bold: true },
      { text: "." },
    );
  } else {
    segments.push(
      { text: `, which you kept, ${subject} comes out ` },
      { text: "almost identical", bold: true },
      { text: " on every axis we can compare." },
    );
  }

  const quiet = quietDeltas(result)
    // Nearest-to-legible first: if the list has to be cut, the axes that came
    // closest to saying something are the ones worth naming.
    .sort((a, b) => b.normalised - a.normalised)
    .map((delta) => AXIS_LABEL[delta.axis].toLowerCase());
  if (quiet.length) {
    segments.push(
      { text: " Everything else we compared — " },
      { text: list(quiet), bold: true },
      { text: " — is close enough that you would not pick the two apart." },
    );
  }

  return segments;
}

/**
 * *"this pair is 20% lighter"*, not *"this jeans is"*.
 *
 * `TYPE_NOUN` is built for the *anchor's* name — "the Levis 511 **jeans** you
 * bought in April" — where a plural reads correctly. As the subject of a
 * sentence the same word does not, and the two garment types that are plurals
 * are also the two the demo leans on hardest.
 */
/** Every fabric axis came in below its floor and only the colour spoke. */
function colourOnly(result: EngineResult): boolean {
  return result.axesUsed.length === 1 && result.axesUsed[0] === "colour";
}

function subjectOf(viewed: Product): string {
  if (viewed.garmentType === "jeans" || viewed.garmentType === "trackpants") {
    return "this pair";
  }
  return `this ${TYPE_NOUN[viewed.garmentType]}`;
}

/** The same paragraph as one string, for the content-rule checks and for tests. */
export function proseText(result: EngineResult, viewed: Product): string {
  return prose(result, viewed)
    .map((segment) => segment.text)
    .join("");
}

/* ------------------------------------------------------------------ *
 * The invite variant
 * ------------------------------------------------------------------ */

/**
 * What the sheet says when there is no comparison to explain.
 *
 * An invitation is not a failure — it is what Myntra itself does when it cannot
 * recommend a size (`reference-capture.md` §24), and the sheet behind it should
 * say plainly which half of the pair is missing. `INVITE_NO_HISTORY` means this
 * profile owns nothing; `INVITE_NO_TYPE` means it owns nothing of this kind.
 *
 * `SILENT` reaches here only one way — the shopper opened the sheet on a
 * verdict and then switched the anchor to a garment the gate refuses. Tier 1 is
 * already gone from behind the sheet at that point, and the sheet has to say
 * something truthful rather than empty out. What it says is the abstention
 * argument in two sentences, which is a good thing to have on screen during a
 * demo rather than a thing to be embarrassed by.
 */
/*
 * A note on the wording below: it says *"in the past 18 months"* and not *"in
 * the last 18 months"* because `checkProse` bans `\blasts?\b` as a durability
 * claim, and the ban is deliberately blunt. The eval caught the collision, and
 * the right response to a rule that is bluntly right is to write around it
 * rather than to carve an exception into it.
 */
export function inviteProse(result: EngineResult, viewed: Product): string {
  const noun = subjectOf(viewed).replace(/^this /, "");
  if (result.state === "SILENT") {
    return `Against that garment there is not enough published about this ${noun} to say anything we could stand behind. When the data is thin, the feature stays quiet rather than guessing.`;
  }
  if (result.state === "INVITE_NO_HISTORY") {
    return `We compare a garment against something you already own and kept. There is nothing on this profile yet, so there is nothing to compare this ${noun} with.`;
  }
  return `We compare a garment against one of the same kind that you already own and kept. Nothing of this kind has been bought on this profile in the past ${MEMORY_HORIZON_MONTHS} months, so there is nothing to hold this ${noun} against.`;
}
