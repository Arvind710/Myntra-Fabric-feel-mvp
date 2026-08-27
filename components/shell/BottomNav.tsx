"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store/AppStore";
import { Bag, MyntraMark } from "@/components/pdp/icons";

/**
 * The bottom bar — **four tabs, not five** (`reference-capture.md` §11).
 *
 * ```
 * ┌──────────┬──────────────┬──────────────┬──────────┐
 * │    M     │     fwd      │     LUXE     │   Bag ⁶  │
 * │   Home   │  Under ₹999  │    Luxury    │          │
 * └──────────┴──────────────┴──────────────┴──────────┘
 * ```
 *
 * Wishlist and Profile are **not** here — they are top-bar icons. An earlier
 * five-tab assumption was wrong, and it changes the navigation model: the
 * wardrobe and the wishlist are reached from the header, never from the bar.
 *
 * ### `fwd` and `LUXE` are provably non-tappable
 *
 * `architectureplan.md` §5 and `evals.md` §7.1. They are storefronts this
 * artefact does not build, so they render — the bar has four tabs and drawing
 * two of them would be a different app — but they are `<span>`s with no href,
 * no handler and `pointer-events: none`. *Provably* means eval E4 can assert
 * all three: not a link, not a button, and inert to the pointer. An
 * inert-but-clickable tab is the one thing worse than a missing one, because it
 * is the executive's first tap and it goes nowhere.
 */
export function BottomNav() {
  const pathname = usePathname();
  const { bagCount } = useStore();
  const on = (route: string) =>
    route === "/" ? pathname === "/" : pathname.startsWith(route);

  return (
    <nav className="tabbar" data-testid="tabbar" aria-label="Primary">
      <Link
        href="/"
        className="tabbar-tab"
        data-on={on("/")}
        data-testid="tab-home"
        aria-current={on("/") ? "page" : undefined}
      >
        <span className="tabbar-mark">
          <MyntraMark size={22} />
        </span>
        <span className="tabbar-label">Home</span>
      </Link>

      <span
        className="tabbar-tab tabbar-tab-inert"
        data-inert="true"
        data-testid="tab-fwd"
        aria-disabled="true"
      >
        <span className="tabbar-wordmark tabbar-wordmark-fwd">fwd</span>
        <span className="tabbar-label">Under ₹999</span>
      </span>

      <span
        className="tabbar-tab tabbar-tab-inert"
        data-inert="true"
        data-testid="tab-luxe"
        aria-disabled="true"
      >
        <span className="tabbar-wordmark tabbar-wordmark-luxe">LUXE</span>
        <span className="tabbar-label">Luxury</span>
      </span>

      <Link
        href="/bag"
        className="tabbar-tab"
        data-on={on("/bag")}
        data-testid="tab-bag"
        aria-current={on("/bag") ? "page" : undefined}
      >
        <span className="tabbar-mark">
          <Bag size={22} />
          {bagCount > 0 && (
            <span className="tabbar-count" data-testid="tabbar-bag-count">
              {bagCount}
            </span>
          )}
        </span>
        <span className="tabbar-label">Bag</span>
      </Link>
    </nav>
  );
}
