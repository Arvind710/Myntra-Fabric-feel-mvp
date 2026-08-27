/**
 * The engine, wrapped so it cannot take a screen down.
 *
 * `evals.md` §7.2 and `edgecase.md` §9: **there is no visible error state
 * anywhere in this artefact.** The feature either says something true or is not
 * there, and "is not there" has to survive the engine throwing as well as a
 * component throwing.
 *
 * Two guards exist, and this is the lower one. `FeatureBoundary` catches a
 * component that throws while rendering; this catches the engine itself —
 * including on the server pass, where a React boundary would not save the route
 * from a 500. Both roads end in the same place: the widget is absent and the
 * page around it is untouched.
 *
 * It lives in its own file because two callers need it now — the PDP's Tier 1
 * and the wishlist card's one-line variant — and a guard that is written out
 * twice is a guard that will eventually be written out once.
 */

import { evaluate } from "@/lib/engine";
import type { EngineResult } from "@/lib/engine/types";
import type { Order, Product, ProfileId } from "@/data/types";

export function safeEvaluate(
  product: Product,
  orders: Order[],
  profileId: ProfileId,
  anchorOverride?: string,
): EngineResult | null {
  try {
    return evaluate({ viewed: product, orders, profileId, anchorOverride });
  } catch (error) {
    console.warn("[feels-like] the engine declined to answer", error);
    return null;
  }
}
