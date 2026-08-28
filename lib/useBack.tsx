"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useRef } from "react";

/**
 * The route this document opened at. Module scope on purpose: it survives every
 * client navigation and resets on a reload, which is exactly how the session in
 * `lib/store/AppStore.tsx` behaves.
 */
let entry: string | null = null;

/**
 * Records the landing route, once, from the root layout.
 *
 * **It has to mount on every screen, not only on screens with a back arrow.**
 * Recording it inside `useBack` looked equivalent and was not: home has no back
 * arrow, so on the demo's own path the first thing to call the hook was a PDP,
 * and that PDP became "the landing route" for the rest of the session. Reaching
 * the same garment again later — from the wishlist, which is a rehearsed move —
 * then matched the landing route and sent the arrow home instead of back.
 *
 * Renders nothing. It is here rather than in `AppStoreProvider` so that a route
 * change re-renders one empty component instead of everything under the store.
 */
export function EntryRoute() {
  const pathname = usePathname();
  const first = useRef(pathname);
  entry ??= first.current;
  return null;
}

/**
 * The back arrow every screen carries, in one place.
 *
 * **`router.back()` when there is something of ours behind us, home when there
 * is not.** A PDP opened from the wishlist goes back to the wishlist, not to
 * home — that is what the arrow means everywhere else in the app, and the PDP
 * was the one screen that got it wrong, hard-linked to `/`.
 *
 * The second half is the cold open: a route pasted straight into an address
 * bar. `history.back()` there either does nothing — a dead tap, which
 * `architectureplan.md` §5 forbids — or leaves the artefact for whatever the
 * tab was showing before, which is worse. **`window.history.length` cannot tell
 * those apart**: a new-tab page counts as an entry, so a cold-opened PDP looks
 * like it has somewhere to go back to and does not.
 *
 * What can tell them apart is the app's own knowledge of where it started. If
 * the screen you are on is the one this document opened at, nothing of ours is
 * behind you, and home is the only honest answer. Everywhere else, back means
 * back.
 */
export function useBack(): () => void {
  const router = useRouter();
  const pathname = usePathname();

  return useCallback(() => {
    if (pathname !== entry) router.back();
    else router.push("/");
  }, [router, pathname]);
}
