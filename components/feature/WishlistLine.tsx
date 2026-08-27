"use client";

import { safeEvaluate } from "./safeEvaluate";
import { FeatureBoundary } from "./ErrorBoundary";
import { wishlistLine } from "@/lib/tier2";
import { useOrders } from "@/lib/store/AppStore";
import { isOutOfStock } from "@/data/products";
import type { Product, ProfileId } from "@/data/types";
import { Sparkle } from "@/components/pdp/icons";

/**
 * Tier 1, in a list (`architectureplan.md` §8.3).
 *
 * One line. No chart, no switcher, no pill and nothing to open — the card is a
 * reminder of an unresolved decision, not the place to resolve it. It sits
 * **directly beneath the price row and above the `Delivery on …` line**, which
 * `reference-capture.md` §15 identifies as the only horizontal band in the
 * captured card not already carrying commerce information.
 *
 * ### Everything this component does is decide not to render
 *
 * `edgecase.md` §8.2 governs three suppressions, and all three end in `null`
 * with nothing left behind — no empty band, no placeholder, no reserved height:
 *
 * | case | why |
 * |---|---|
 * | out of stock | the card is already saying `OUT OF STOCK` and offering `Similar`; a comparison there is noise |
 * | no verdict | silence is a first-class outcome, and it has to look like the feature was never installed |
 * | would invite | **never invite from a list.** An invitation asks the shopper to go and do something, and the place to ask is the PDP, where the attention already is |
 *
 * The third is the one worth guarding hardest. A wishlist of thirty garments
 * would carry thirty identical requests to tag purchases, which is how a
 * feature stops being a feature and becomes an advertisement for itself.
 * `wishlistLine()` returns `null` for both invite states, so the rule is held
 * in the sentence layer where the eval can reach it rather than here.
 */
export function WishlistLine({
  product,
  profileId,
}: {
  product: Product;
  profileId: ProfileId;
}) {
  return (
    <FeatureBoundary>
      <Line product={product} profileId={profileId} />
    </FeatureBoundary>
  );
}

function Line({ product, profileId }: { product: Product; profileId: ProfileId }) {
  const orders = useOrders();
  // Suppressed before the engine is asked, not after. There is no reading of
  // the wardrobe that changes the answer for a garment nobody can buy.
  if (isOutOfStock(product)) return null;

  const result = safeEvaluate(product, orders, profileId);
  if (!result) return null;
  const line = wishlistLine(result);
  if (!line) return null;

  return (
    <p className="wl-feel" data-testid="wishlist-feel" data-state={result.state}>
      <Sparkle size={12} />
      <span>{line}</span>
    </p>
  );
}
