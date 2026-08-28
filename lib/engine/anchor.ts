/**
 * Stage 2 — pick the reference garment.
 *
 * The five-step rule from `context.md` §3, in order: hard filter on garment
 * type → exclude anything that produced no tactile memory → rank by memory
 * strength → most attribute-similar among those → nothing survives, no block.
 *
 * The exclusions are **structural, not a check** (`architectureplan.md` §6.4).
 * The wardrobe is a selector over orders, so a returned, cancelled, undelivered,
 * non-apparel or other-profile garment is never in the list to begin with —
 * there is no code path that could accidentally offer one, because the exclusion
 * lives in the shape of the data rather than in a filter someone might forget.
 */

import { MEMORY_HORIZON_MONTHS, MEMORY_POOL, MEMORY_WEIGHTS } from "@/lib/config";
import { APPAREL_TYPES, ELIGIBLE_STATUSES } from "@/data/types";
import type { Order, Product, ProfileId } from "@/data/types";
import { similarity, typesComparable } from "./deltas";
import { monthOf, monthsAgo, shortName } from "./language";
import type { AnchorCandidate } from "./types";

/**
 * The wardrobe: what this shopper owns and could still feel in their hands.
 *
 * `architectureplan.md` §6.4 writes it as a three-line filter and every line is
 * load-bearing. The profile clause is DEMO-CRITICAL: without it the engine can
 * compare the shopper's jeans against a kurta bought for their mother
 * (`edgecase.md` §4.2).
 */
export function wardrobe(
  orders: Order[],
  profileId: ProfileId,
  catalogue: Map<string, Product>,
): Order[] {
  return orders.filter((order) => {
    if (!ELIGIBLE_STATUSES.has(order.status)) return false;
    if (order.purchasedFor !== profileId) return false;
    const product = catalogue.get(order.productId);
    // An order pointing at nothing is silently absent from the wardrobe, and
    // from the order list as well (`edgecase.md` §9).
    if (!product) return false;
    return APPAREL_TYPES.includes(product.garmentType);
  });
}

/**
 * Memory strength — recency · kept · repeat · reviewed (`context.md` §3 step 3).
 * The anchor has to be **vivid**: a fact without a referent triggers nothing.
 */
function memoryScore(monthsOld: number, timesBought: number, reviewed: boolean): number {
  const recency = Math.max(0, 1 - monthsOld / MEMORY_HORIZON_MONTHS) * MEMORY_WEIGHTS.recency;
  const repeat = timesBought > 1 ? MEMORY_WEIGHTS.repeat : 0;
  return recency + repeat + (reviewed ? MEMORY_WEIGHTS.reviewed : 0);
}

function phraseFor(product: Product, order: Order, timesBought: number): string {
  const name = shortName(product);
  // A repeat purchase is worth saying out loud — it is the strongest memory
  // signal the wardrobe holds (`edgecase.md` §5).
  if (timesBought > 1) return `the ${name} you've bought twice`;
  return `the ${name} you bought in ${monthOf(order.orderedAt)}`;
}

/**
 * One row per **garment**, not per purchase. Two orders of the same jeans are
 * one pair of jeans in the shopper's memory; showing it twice in the switcher
 * would look broken, and the second order is a signal about the first rather
 * than a candidate of its own.
 */
function collapse(orders: Order[], catalogue: Map<string, Product>): AnchorCandidate[] {
  const byProduct = new Map<string, Order[]>();
  for (const order of orders) {
    const list = byProduct.get(order.productId);
    if (list) list.push(order);
    else byProduct.set(order.productId, [order]);
  }

  const candidates: AnchorCandidate[] = [];
  for (const [productId, group] of byProduct) {
    const product = catalogue.get(productId);
    if (!product) continue;
    // The most recent purchase represents the garment: it is the one whose date
    // the sentence names, and the one memory decay is measured from.
    const sorted = [...group].sort((a, b) => {
      const byDate = Date.parse(b.orderedAt) - Date.parse(a.orderedAt);
      return byDate !== 0 ? byDate : a.id.localeCompare(b.id);
    });
    const order = sorted[0];
    const timesBought = group.length;
    const reviewed = group.some((entry) => entry.reviewed);
    const monthsOld = monthsAgo(order.orderedAt);

    candidates.push({
      order,
      product,
      timesBought,
      monthsAgo: monthsOld,
      beyondHorizon: monthsOld > MEMORY_HORIZON_MONTHS,
      reviewed,
      memoryScore: memoryScore(monthsOld, timesBought, reviewed),
      similarity: null,
      phrase: phraseFor(product, order, timesBought),
      label: `${shortName(product)} · ${monthOf(order.orderedAt)}`,
    });
  }
  return candidates;
}

/**
 * Everything the switcher may offer: every eligible garment of a comparable
 * type, ranked by memory strength, **including the ones past the memory
 * horizon** — marked with their date, never chosen by default. The shopper
 * knows what they remember better than a constant does (`edgecase.md` §4.4).
 */
export function anchorCandidates(
  viewed: Product,
  orders: Order[],
  profileId: ProfileId,
  catalogue: Map<string, Product>,
): AnchorCandidate[] {
  const owned = wardrobe(orders, profileId, catalogue);
  const comparable = owned.filter((order) => {
    const product = catalogue.get(order.productId);
    if (!product) return false;
    // Never compare a garment to itself — that is OWNED, resolved upstream.
    if (product.id === viewed.id) return false;
    return typesComparable(viewed, product);
  });

  return collapse(comparable, catalogue)
    .map((candidate) => ({
      ...candidate,
      similarity: similarity(viewed, candidate.product),
    }))
    .sort((a, b) => {
      // Beyond the horizon is a hard demotion, not a small penalty: those
      // garments exist in the switcher, below everything still vivid.
      if (a.beyondHorizon !== b.beyondHorizon) return a.beyondHorizon ? 1 : -1;
      if (b.memoryScore !== a.memoryScore) return b.memoryScore - a.memoryScore;
      // Deterministic across reloads, which is the whole of `evals.md` A7.
      return a.order.id.localeCompare(b.order.id);
    });
}

export interface AnchorChoice {
  anchor: AnchorCandidate | null;
  reason: string;
}

/**
 * The default anchor: **the most attribute-similar among the strongest
 * remembered** (`architectureplan.md` §7.2). Memory strength decides the
 * shortlist, similarity decides the pick — the ordering matters, because the
 * closest garment in the catalogue is worthless as a referent if the shopper
 * cannot picture it.
 */
export function selectAnchor(candidates: AnchorCandidate[]): AnchorChoice {
  const vivid = candidates.filter((candidate) => !candidate.beyondHorizon);
  if (!vivid.length) {
    return {
      anchor: null,
      reason: candidates.length
        ? `every candidate is past the ${MEMORY_HORIZON_MONTHS}-month memory horizon`
        : "no eligible garment of a comparable type",
    };
  }

  const pool = vivid.slice(0, MEMORY_POOL);
  let best = pool[0];
  for (const candidate of pool.slice(1)) {
    // Strictly less: a tie leaves the earlier candidate in place, and the pool
    // is already in memory-strength order, so similarity ties break by memory
    // and then by order id (`edgecase.md` §5).
    if ((candidate.similarity ?? Infinity) < (best.similarity ?? Infinity)) best = candidate;
  }

  const rank = [
    best.timesBought > 1 ? "bought twice" : `bought ${best.monthsAgo} months ago`,
    best.reviewed ? "reviewed" : null,
    pool.length > 1 ? `most similar of ${pool.length} remembered` : "the only one remembered",
  ]
    .filter(Boolean)
    .join(", ");

  return { anchor: best, reason: rank };
}

/** The shopper's manual pick from the switcher, validated against the list. */
export function resolveOverride(
  candidates: AnchorCandidate[],
  orderId: string | undefined,
): AnchorCandidate | null {
  if (!orderId) return null;
  return candidates.find((candidate) => candidate.order.id === orderId) ?? null;
}

/**
 * Does the shopper already own this exact garment? Same SKU, or the same product
 * in another size — fabric does not vary by size (`edgecase.md` §5).
 *
 * A different colourway is **not** owned: it is a real comparison with only the
 * colour axis live.
 */
export function ownedOrder(
  viewed: Product,
  orders: Order[],
  profileId: ProfileId,
  catalogue: Map<string, Product>,
): Order | null {
  const owned = wardrobe(orders, profileId, catalogue).filter(
    (order) => order.productId === viewed.id,
  );
  if (!owned.length) return null;
  return [...owned].sort((a, b) => {
    const byDate = Date.parse(b.orderedAt) - Date.parse(a.orderedAt);
    return byDate !== 0 ? byDate : a.id.localeCompare(b.id);
  })[0];
}
