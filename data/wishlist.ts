/**
 * The seeded wishlist — the doubt the shopper has not resolved yet.
 *
 * `problemstatement.md` §3 is that a wishlist is where an unresolved decision
 * goes to wait, so an empty one is the single worst state this screen can open
 * in: it demonstrates nothing, and the Tier-1 wishlist variant
 * (`architectureplan.md` §8.3) has nothing to render beside. The session store
 * starts from this list and the demo adds to it by tapping hearts, exactly as
 * it starts from a seeded order history and adds to it by buying.
 *
 * **Five garments, each carrying one of the cases `edgecase.md` §8.2 governs.**
 * That is why these five and not five others:
 *
 * | garment | state | what the card does |
 * |---|---|---|
 * | Roadster slim jeans | `VERDICT_CONTRAST` vs the Levi's | the line renders — the reason the screen exists |
 * | HRX logo tee, green | `VERDICT_*` on colour | a second, differently-shaped line, so one sentence is not the whole demo |
 * | Flying Machine jeans | out of stock | **suppressed** — the card is already saying `OUT OF STOCK` |
 * | Wrangler relaxed jeans | `SILENT` — Myntra publishes no composition | **suppressed silently**, and the card is otherwise complete |
 * | Adidas track pants | `INVITE_NO_TYPE` | **suppressed** — never invite from a list |
 *
 * The last three are the point of the fixture. Three of the five cards carry no
 * comparison line at all, and nothing on them marks the absence — no empty
 * band, no placeholder, no apology. A list is not where a feature asks for
 * something; the invitation belongs on the PDP where the attention is.
 */

import type { ProductId } from "./types";

export const WISHLIST: ProductId[] = [
  "jeans-roadster-slim",
  "tshirt-hrx-logo-green",
  "jeans-flying-machine",
  "jeans-wrangler-relaxed",
  "trackpants-adidas",
];
