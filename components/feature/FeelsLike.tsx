"use client";

import { useEffect, useState } from "react";
import { DebugOverlay } from "./DebugOverlay";
import { FeatureBoundary } from "./ErrorBoundary";
import { TierOne } from "./TierOne";
import { TierTwo } from "./TierTwo";
import { evaluate } from "@/lib/engine";
import { ORDERS } from "@/data/orders";
import type { Product, ProfileId } from "@/data/types";

/**
 * The feature, as one widget (`architectureplan.md` §8).
 *
 * Everything Feels Like contributes to the PDP hangs off this component and
 * nothing else does, which is the shape of the argument as much as the shape of
 * the code: *one new widget in an existing list*. Delete this line from
 * `Pdp.tsx` and what is left is a Myntra product page with nothing missing.
 *
 * It owns three pieces of state and no more:
 *
 * - **which profile** is being shopped for — the DEMO-CRITICAL attribution
 *   filter (`edgecase.md` §4.2), switchable inside Tier 2 so it can be shown in
 *   one tap rather than described
 * - **which garment** anchors the comparison, when the shopper overrules the
 *   default
 * - **whether the sheet is open**
 *
 * The engine is re-run on every change rather than memoised, and the sentence is
 * read straight out of that run. There is no second copy of the verdict anywhere
 * in the tree, which is what makes the stale-sentence bug — *"the most likely
 * defect in this feature"* (`edgecase.md` §5) — unrepresentable rather than
 * merely tested for.
 *
 * Switching profile clears the anchor override: an order id from one person's
 * wardrobe means nothing in another's, and carrying it across is precisely the
 * cross-profile leak the filter exists to prevent.
 */
export function FeelsLike({
  product,
  profileId,
  anchorOverride,
  debug = false,
  forceError = false,
}: {
  product: Product;
  profileId: ProfileId;
  anchorOverride?: string;
  debug?: boolean;
  forceError?: boolean;
}) {
  const [profile, setProfile] = useState<ProfileId>(profileId);
  const [anchorId, setAnchorId] = useState<string | undefined>(anchorOverride);
  const [open, setOpen] = useState(false);

  /*
   * `?error=1` throws **after hydration**, not during render
   * (`evals.md` §7.2). Throwing during the server pass takes the whole route
   * down with a 500 rather than exercising the boundary, which is the opposite
   * of the thing being asserted — and it is not the realistic failure either.
   * A feature that breaks in the room breaks on a tap.
   */
  const [live, setLive] = useState(false);
  useEffect(() => setLive(true), []);

  return (
    <FeatureBoundary>
      <Feature
        product={product}
        profile={profile}
        anchorId={anchorId}
        open={open}
        debug={debug}
        forceError={forceError && live}
        onOpen={() => setOpen(true)}
        onClose={() => setOpen(false)}
        onProfile={(id) => {
          setProfile(id);
          setAnchorId(undefined);
        }}
        onAnchor={setAnchorId}
      />
    </FeatureBoundary>
  );
}

function safeEvaluate(
  product: Product,
  profileId: ProfileId,
  anchorOverride?: string,
) {
  try {
    return evaluate({ viewed: product, orders: ORDERS, profileId, anchorOverride });
  } catch (error) {
    console.warn("[feels-like] the engine declined to answer", error);
    return null;
  }
}

function Feature({
  product,
  profile,
  anchorId,
  open,
  debug,
  forceError,
  onOpen,
  onClose,
  onProfile,
  onAnchor,
}: {
  product: Product;
  profile: ProfileId;
  anchorId?: string;
  open: boolean;
  debug: boolean;
  forceError: boolean;
  onOpen: () => void;
  onClose: () => void;
  onProfile: (id: ProfileId) => void;
  onAnchor: (orderId: string) => void;
}) {
  // `evals.md` §7.2 — error injection, exercising the real boundary on the real
  // page rather than a harness.
  if (forceError) throw new Error("injected: the feature failed to render");

  const result = safeEvaluate(product, profile, anchorId);
  // Belt as well as braces. The boundary above catches a component that throws
  // while rendering; this catches the engine itself, on the server pass too,
  // where a boundary would not save the route from a 500. Both roads end in the
  // same place: the widget is not there, and the PDP is untouched.
  if (!result) return null;

  return (
    <>
      <TierOne result={result} onExplain={onOpen} />
      {open && (
        <TierTwo
          result={result}
          product={product}
          profileId={profile}
          onProfile={onProfile}
          onAnchor={onAnchor}
          onClose={onClose}
        />
      )}
      {debug && (
        <DebugOverlay
          result={result}
          product={product}
          profileId={profile}
          anchorOverride={anchorId}
        />
      )}
    </>
  );
}
