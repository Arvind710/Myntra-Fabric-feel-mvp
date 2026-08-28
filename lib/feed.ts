import { safeEvaluate } from "@/components/feature/safeEvaluate";
import { SHOPPABLE } from "@/data/products";
import type { Order, Product, ProfileId } from "@/data/types";

/**
 * The order the home feed puts garments in — **most to say first**.
 *
 * The catalogue's own order is the order the data was authored in, and on the
 * seeded wardrobe that puts four garments the shopper already owns among the
 * first seven. Somebody handed the artefact cold opened the top of the feed,
 * tapped two or three of them, read *"You already own this in 32"* each time,
 * and concluded the feature was not working. It was working perfectly. It was
 * answering a question nobody asks about a garment in their own wardrobe.
 *
 * So the feed leads with the garments the feature has a comparison for:
 *
 * | rank | state | what the shopper sees on the PDP |
 * |---|---|---|
 * | 0 | `VERDICT_*` | a comparison — the thing being pitched |
 * | 1 | `INVITE_*` | an invitation, which is the feature speaking too |
 * | 2 | `OWNED` | *"you already own this"* — true, and not a demonstration |
 * | 3 | `SILENT` | nothing at all, by design |
 *
 * **This is ranking, not hiding.** Every garment is still in the feed, still in
 * its category listing and still findable by search; the abstention product is
 * still the abstention product. What changes is which of them the first
 * screenful is spent on, and a real recommender ranking by "what can we tell
 * you about this" is doing exactly what this does.
 *
 * It reads the **live** wardrobe, so a garment bought during the demo sinks
 * down the feed on the way back to home — which is the loop closing again,
 * from the other end.
 *
 * `safeEvaluate` rather than `evaluate`: this runs on a screen that has no
 * feature on it, and an engine that threw here would take down the home page
 * rather than one card. A garment the engine cannot answer for sorts last,
 * which is where an unanswerable garment belongs anyway.
 */
const RANK: Record<string, number> = {
  VERDICT_CONTRAST: 0,
  VERDICT_SIMILAR: 0,
  VERDICT_CAUTION: 0,
  INVITE_NO_TYPE: 1,
  INVITE_NO_HISTORY: 1,
  OWNED: 2,
  SILENT: 3,
};

export function feedOrder(orders: Order[], profileId: ProfileId): Product[] {
  const ranked = SHOPPABLE.map((product, index) => {
    const result = safeEvaluate(product, orders, profileId);
    return { product, index, rank: result ? (RANK[result.state] ?? 3) : 3 };
  });
  // Ties keep the catalogue's own order, so the feed is stable between renders
  // and identical on the server and the client.
  ranked.sort((a, b) => a.rank - b.rank || a.index - b.index);
  return ranked.map((row) => row.product);
}
