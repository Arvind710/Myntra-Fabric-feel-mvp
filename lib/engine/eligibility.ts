/**
 * Stage 1 — does the viewed garment have enough of a fabric profile to say
 * anything at all? (`architectureplan.md` §7.1)
 *
 * The bar is **two axes at `medium` or better**. One axis is a fragment, not a
 * verdict, and shipping fragments is the failure mode this whole project exists
 * to avoid (`problemstatement.md` §7).
 *
 * Failing here is row 4 of the truth table: the missing piece is Myntra's, not
 * the shopper's, so the feature stays silent rather than inviting work that
 * could not help (`edgecase.md` §3). The Wrangler in the demo catalogue fails
 * exactly here, and it is not special-cased anywhere — it simply has one axis.
 */

import type { AxisId, Confidence, Product } from "@/data/types";

const CONFIDENCE_RANK: Record<Confidence, number> = {
  none: 0,
  low: 1,
  medium: 2,
  high: 3,
};

export function atLeastMedium(confidence: Confidence): boolean {
  return CONFIDENCE_RANK[confidence] >= CONFIDENCE_RANK.medium;
}

/** The weaker of two confidences. Deltas carry the minimum of the pair (§7.3). */
export function minConfidence(a: Confidence, b: Confidence): Confidence {
  return CONFIDENCE_RANK[a] <= CONFIDENCE_RANK[b] ? a : b;
}

export function rankConfidence(confidence: Confidence): number {
  return CONFIDENCE_RANK[confidence];
}

/** The axes that could appear in a sentence: `medium` confidence or better. */
export function usableAxes(product: Product): AxisId[] {
  return (Object.entries(product.fabric.axes) as [AxisId, { confidence: Confidence }][])
    .filter(([, axis]) => atLeastMedium(axis.confidence))
    .map(([id]) => id)
    .sort();
}

export function isEligible(product: Product): boolean {
  return usableAxes(product).length >= 2;
}
