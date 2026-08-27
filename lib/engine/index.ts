/**
 * The engine, end to end (`architectureplan.md` §7).
 *
 * ```
 *   1. OWNED?       the shopper already has this garment
 *   2. ELIGIBILITY  does the viewed item have a fabric profile?   ──▶ ✕ silent
 *   3. ANCHOR       pick the reference garment                    ──▶ ✕ invite
 *   4. DELTAS       compute per-axis difference
 *   5. VERDICT      rank, cap at two, generate the sentence
 *   6. GATE         confidence and legibility thresholds          ──▶ ✕ silent
 * ```
 *
 * Pure and deterministic: same inputs, byte-identical output, every time. The
 * demo is a performance, and the same tap must produce the same words in the
 * room as it did in rehearsal (`evals.md` §4.5).
 *
 * **On the ordering of steps 1 and 2.** OWNED is resolved before eligibility, so
 * a garment with no fabric data still says *"you already own this"* — the claim
 * needs no axes, and `edgecase.md` §8.3 requires it explicitly: buy the
 * abstention product during the demo, view it again, and the answer is OWNED.
 * The truth table in `edgecase.md` §3 governs the *comparison* path below it,
 * which is where thin catalogue data has to mean silence.
 */

import { PRODUCTS } from "@/data/products";
import type { Product } from "@/data/types";
import { anchorCandidates, ownedOrder, resolveOverride, selectAnchor, wardrobe } from "./anchor";
import { axisDeltas, colourDelta } from "./deltas";
import { isEligible, usableAxes } from "./eligibility";
import { gate } from "./gate";
import { monthOf, TYPE_INVITE } from "./language";
import type { AxisDelta, EngineInput, EngineResult, Trace } from "./types";
import { buildVerdict, type VerdictShape } from "./verdict";

const SHAPE_STATE: Record<VerdictShape, EngineResult["state"]> = {
  contrast: "VERDICT_CONTRAST",
  "colour-only": "VERDICT_CONTRAST",
  similar: "VERDICT_SIMILAR",
  caution: "VERDICT_CAUTION",
};

function catalogueMap(catalogue: Product[]): Map<string, Product> {
  return new Map(catalogue.map((product) => [product.id, product]));
}

function emptyTrace(overrides: Partial<Trace> = {}): Trace {
  return {
    usableAxes: [],
    eligible: false,
    wardrobeSize: 0,
    candidateCount: 0,
    anchorReason: "",
    gate: [],
    warnings: [],
    ...overrides,
  };
}

export function evaluate(input: EngineInput): EngineResult {
  const { viewed, orders, profileId } = input;
  const catalogue = catalogueMap(input.catalogue ?? PRODUCTS);
  const usable = usableAxes(viewed);
  const owned = wardrobe(orders, profileId, catalogue);
  const trace = emptyTrace({ usableAxes: usable, wardrobeSize: owned.length });

  /* ---- 1. OWNED — never compare a garment to itself (`edgecase.md` §5) ---- */
  const already = ownedOrder(viewed, orders, profileId, catalogue);
  if (already) {
    return {
      state: "OWNED",
      sentence: `You already own this in ${already.size}, bought in ${monthOf(already.orderedAt)}.`,
      anchor: null,
      candidates: [],
      showSwitcher: false,
      claims: [],
      deltas: [],
      colour: null,
      axesUsed: [],
      confidence: null,
      reason: `owned: order ${already.id}`,
      trace: { ...trace, eligible: isEligible(viewed), anchorReason: "the shopper owns this SKU" },
    };
  }

  /* ---- 2. Eligibility — truth table rows 4–6, all silent ---- */
  if (!isEligible(viewed)) {
    return {
      state: "SILENT",
      sentence: null,
      anchor: null,
      candidates: [],
      showSwitcher: false,
      claims: [],
      deltas: [],
      colour: null,
      axesUsed: [],
      confidence: null,
      // Silence here is the honest answer, not a failure: the missing piece is
      // Myntra's, and inviting the shopper to supply an anchor would be work
      // requested that cannot help (`edgecase.md` §3).
      reason: `silent: ${usable.length} axis at medium or better, needs 2`,
      trace,
    };
  }
  trace.eligible = true;

  /* ---- 3. Anchor ---- */
  if (!owned.length) {
    return invite("INVITE_NO_HISTORY", viewed, trace);
  }

  const candidates = anchorCandidates(viewed, orders, profileId, catalogue);
  trace.candidateCount = candidates.length;
  if (!candidates.length) {
    return invite("INVITE_NO_TYPE", viewed, trace, candidates.length);
  }

  const override = resolveOverride(candidates, input.anchorOverride);
  const chosen = override ? { anchor: override, reason: "chosen by the shopper" } : selectAnchor(candidates);
  trace.anchorReason = chosen.reason;

  if (!chosen.anchor) {
    // Every candidate is past the memory horizon. It stays an invitation rather
    // than a comparison — the garment is still offered in the switcher, so the
    // shopper can overrule the constant (`edgecase.md` §4.4). Unreachable from
    // the seeded wardrobe, which straddles the horizon in every hero type.
    return invite("INVITE_NO_TYPE", viewed, trace, candidates.length, candidates);
  }
  const anchor = chosen.anchor;

  /* ---- 4. Deltas ---- */
  const deltas = axisDeltas(viewed, anchor.product);
  const colour = colourDelta(viewed, anchor.product);
  trace.warnings = warningsFor(deltas, colour.excluded !== null);

  /* ---- 5. Verdict ---- */
  const verdict = buildVerdict(anchor, deltas, colour);

  /* ---- 6. Gate ---- */
  const outcome = gate(anchor, usable, verdict.shape, verdict.claims);
  trace.gate = outcome.conditions;

  if (!outcome.pass) {
    return {
      state: "SILENT",
      sentence: null,
      anchor,
      candidates,
      showSwitcher: false,
      claims: [],
      deltas,
      colour,
      axesUsed: [],
      confidence: null,
      reason: outcome.reason,
      trace,
    };
  }

  return {
    state: SHAPE_STATE[verdict.shape],
    sentence: verdict.sentence,
    anchor,
    candidates,
    // A picker with one option looks broken (`edgecase.md` §5).
    showSwitcher: candidates.length > 1,
    claims: verdict.claims,
    deltas,
    colour,
    axesUsed: verdict.axesUsed,
    confidence: verdict.confidence,
    reason: `${verdict.shape}: ${outcome.reason}`,
    trace,
  };
}

function invite(
  state: "INVITE_NO_HISTORY" | "INVITE_NO_TYPE",
  viewed: Product,
  trace: Trace,
  candidateCount = 0,
  candidates: EngineResult["candidates"] = [],
): EngineResult {
  return {
    state,
    sentence:
      state === "INVITE_NO_HISTORY"
        ? "Tell us what you already own and we'll compare the feel."
        : `Own ${TYPE_INVITE[viewed.garmentType]}? Tap it and we'll compare.`,
    anchor: null,
    candidates,
    showSwitcher: false,
    claims: [],
    deltas: [],
    colour: null,
    axesUsed: [],
    confidence: null,
    reason:
      state === "INVITE_NO_HISTORY"
        ? "invite: no eligible orders for this profile"
        : candidateCount === 0
          ? "invite: nothing of a comparable garment type in the wardrobe"
          : `invite: ${candidateCount} candidate(s), all past the memory horizon`,
    trace: { ...trace, candidateCount },
  };
}

/**
 * Suspect data is dropped and **logged**, not spoken: a pair of jeans 300%
 * heavier than another is a bad record, not a finding (`edgecase.md` §6.3).
 * Collected into the trace rather than printed, because the engine has no side
 * effects — the sweep and the debug overlay are where these surface.
 */
function warningsFor(deltas: AxisDelta[], patterned: boolean): string[] {
  const warnings = deltas
    .filter((delta) => delta.exceedsCeiling)
    .map(
      (delta) =>
        `${delta.axis} delta ${delta.magnitude.toFixed(1)} exceeds its sanity ceiling — dropped as suspect data`,
    );
  if (patterned) {
    warnings.push("colour axis dropped: a stripe or check has no honest dominant hex");
  }
  return warnings;
}

export * from "./types";
export { usableAxes, isEligible } from "./eligibility";
export { wardrobe, anchorCandidates, selectAnchor } from "./anchor";
export { axisDeltas, colourDelta, comparableAxes, similarity } from "./deltas";
export { buildVerdict, colourPhrase, axisClaim, claimsPhrase } from "./verdict";
export { gate } from "./gate";
export {
  shortName,
  shortBrand,
  monthOf,
  formatPercent,
  formatMultiple,
} from "./language";
