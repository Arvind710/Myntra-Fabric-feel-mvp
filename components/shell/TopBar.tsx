"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store/AppStore";
import { SHIPPING_ADDRESS } from "@/data/user";
import {
  Bag,
  Bell,
  Camera,
  ChevronDown,
  Heart,
  Mic,
  MyntraMark,
  Person,
  Pin,
} from "@/components/pdp/icons";

/**
 * The persistent top bar — two rows, sticky (`reference-capture.md` §12).
 *
 * ```
 * 📍 Deliver to <Name> - <address, truncated…> ⌄            [₹0 💵]
 * ┌──────────────────────────────────┐
 * │ M  "Jeans"              🎤  📷   │   🔔²   ♡   ◎
 * └──────────────────────────────────┘
 * ```
 *
 * **Every icon on this bar now goes somewhere except the bell.**
 * `architectureplan.md` §5 — *there is no such thing as an inert-but-clickable
 * control in this build* — cuts both ways, and P5 is where it cuts the other
 * way: search, wishlist and profile were marks until their screens existed, and
 * building the screens is what turns them back into controls. The bell stays a
 * mark, because a notification centre is a screen this artefact does not build.
 */

/**
 * The rotating placeholder, in the order it was observed cycling
 * (`reference-capture.md` §12). It is the single most recognisable motion on
 * Myntra's home screen — the bar is otherwise static, so a still search field
 * reads as a screenshot rather than as the app.
 */
const PLACEHOLDERS = [
  "Jeans",
  "Tops",
  "Dresses",
  "Shirts",
  "Joggers",
  "Pants",
  "Shoes",
  "Midi Skirt",
];

const ROTATE_MS = 2600;

export function TopBar() {
  const { bagCount, wishlist } = useStore();
  /*
   * Starts at 0 on both passes, so the server's HTML and the client's first
   * render agree; the rotation begins after hydration. An index seeded from the
   * clock would be a hydration mismatch and a different word every reload.
   */
  const [term, setTerm] = useState(0);

  useEffect(() => {
    const timer = setInterval(
      () => setTerm((index) => (index + 1) % PLACEHOLDERS.length),
      ROTATE_MS,
    );
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="topbar" data-testid="topbar">
      <div className="topbar-row topbar-row-address">
        <span className="topbar-address">
          <Pin size={15} />
          <span className="topbar-address-text">
            Deliver to <b>{SHIPPING_ADDRESS.name.split(" ")[0]}</b> -{" "}
            {SHIPPING_ADDRESS.line}
          </span>
          <ChevronDown size={14} />
        </span>
        <span className="topbar-cash">
          <span className="topbar-cash-value">₹0</span>
          <span className="topbar-cash-label">MynCash</span>
        </span>
      </div>

      <div className="topbar-row topbar-row-search">
        <Link href="/search" className="topbar-search" aria-label="Search">
          <MyntraMark size={20} />
          <span className="topbar-search-term" data-testid="search-placeholder">
            &ldquo;{PLACEHOLDERS[term]}&rdquo;
          </span>
          {/* The mic and the camera are marks inside a control: voice and visual
              search are two more screens, and neither is what this pitch is
              about. Tapping anywhere on the field opens the search screen. */}
          <span className="topbar-search-icons">
            <Mic size={18} />
            <Camera size={18} />
          </span>
        </Link>
        {/* No notification centre, so no control. */}
        <span className="topbar-icon">
          <Bell size={21} />
          <span className="topbar-badge">2</span>
        </span>
        <Link
          href="/wishlist"
          className="topbar-icon topbar-icon-live"
          aria-label="Wishlist"
        >
          <Heart size={21} />
          {wishlist.length > 0 && (
            <span className="topbar-badge" data-testid="topbar-wishlist-count">
              {wishlist.length}
            </span>
          )}
        </Link>
        <Link
          href="/profile"
          className="topbar-icon topbar-avatar"
          aria-label="Profile"
        >
          <Person size={20} />
        </Link>
        <Link href="/bag" className="topbar-icon topbar-icon-live" aria-label="Bag">
          <Bag size={21} />
          {bagCount > 0 && (
            <span className="topbar-badge" data-testid="topbar-bag-count">
              {bagCount}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}

/**
 * `ALL · MEN · WOMEN · KIDS` — home only, directly under the bar
 * (`reference-capture.md` §12). One feed is built, so the other three are marks
 * rather than tabs.
 */
export function AudienceTabs() {
  const tabs = ["ALL", "MEN", "WOMEN", "KIDS"];
  return (
    <div className="audience" data-testid="audience-tabs">
      {tabs.map((tab) => (
        <span
          key={tab}
          className={tab === "ALL" ? "audience-tab audience-tab-on" : "audience-tab"}
        >
          {tab}
        </span>
      ))}
      <span className="audience-grid">
        <Grid />
      </span>
    </div>
  );
}

function Grid() {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} aria-hidden="true" fill="currentColor">
      <rect x="3" y="3" width="7" height="7" rx="1.2" />
      <rect x="14" y="3" width="7" height="7" rx="1.2" />
      <rect x="3" y="14" width="7" height="7" rx="1.2" />
      <rect x="14" y="14" width="7" height="7" rx="1.2" />
    </svg>
  );
}
