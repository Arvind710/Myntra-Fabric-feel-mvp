"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect } from "react";

/**
 * The route this document opened at. Module scope on purpose: it survives every
 * client navigation and resets on a reload, which is exactly how the session in
 * `lib/store/AppStore.tsx` behaves.
 */
let entry: string | null = null;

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

  useEffect(() => {
    entry ??= pathname;
  }, [pathname]);

  return useCallback(() => {
    if (pathname !== entry) router.back();
    else router.push("/");
  }, [router, pathname]);
}
