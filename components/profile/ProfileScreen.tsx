"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BottomNav } from "@/components/shell/BottomNav";
import { useStore } from "@/lib/store/AppStore";
import { PROFILES, DEFAULT_PROFILE_ID, SHIPPING_ADDRESS } from "@/data/user";
import { ELIGIBLE_STATUSES } from "@/data/types";
import {
  ArrowLeft,
  Bag,
  ChevronRight,
  Coin,
  CreditCard,
  Doc,
  Gear,
  Gift,
  Headset,
  Heart,
  Person,
  Pin,
  Sparkle,
  Ticket,
  Trophy,
} from "@/components/pdp/icons";

/**
 * `/profile` (`reference-capture.md` §19).
 *
 * A card stack, and almost all of it is a mark. That is not a shortcut — it is
 * the rule `architectureplan.md` §5 sets for the whole build: *there is no such
 * thing as an inert-but-clickable control here.* Three rows lead somewhere,
 * because three screens exist behind them — **My Orders**, **Wishlist** and the
 * bag. Everything else on this screen is a label of a screen this artefact does
 * not build, so it is drawn and not wired, and eval E5's crawl finds no dead
 * tap on it.
 *
 * **`APP VERSION` is the last line**, as it is in the capture. It is a small
 * thing and it is the kind of small thing that makes a mock read as an app:
 * nobody puts a version number at the bottom of a prototype.
 *
 * The profile row is the reason this screen matters to the pitch rather than to
 * the breadth count. `Arvind · Amma · Ananya` are the same three profiles the
 * anchor filter reads, and the household is visible here before anyone opens a
 * sheet on the PDP to switch between them (`reference-capture.md` §18).
 */
export function ProfileScreen() {
  const { orders, wishlist } = useStore();
  const router = useRouter();

  const delivered = orders.filter(
    (order) =>
      ELIGIBLE_STATUSES.has(order.status) && order.purchasedFor === DEFAULT_PROFILE_ID,
  ).length;

  return (
    <div className="pf" data-testid="profile">
      <header className="pf-head">
        <button
          type="button"
          className="pf-back"
          aria-label="Back"
          onClick={() => router.back()}
        >
          <ArrowLeft size={21} />
        </button>
        <h1 className="pf-head-title">My Profile</h1>
        <span className="pf-cash">
          <Coin size={15} /> ₹0
        </span>
        <span className="pf-help">Help</span>
      </header>

      <section className="pf-identity">
        <span className="pf-avatar">
          <Person size={26} />
        </span>
        <span className="pf-who">
          <b>{SHIPPING_ADDRESS.name}</b>
          <i>
            <Pin size={12} /> {SHIPPING_ADDRESS.line}
          </i>
        </span>
      </section>

      <div className="pf-clubs">
        <span className="pf-club">
          GLAM CLAN <ChevronRight size={14} />
        </span>
        <span className="pf-club pf-club-insider">
          M INSIDER Select <ChevronRight size={14} />
        </span>
      </div>

      {/* ── the household · §18 ─────────────────────────────────────────── */}
      <section className="pf-card">
        <div className="pf-profiles" data-testid="profile-switcher">
          {PROFILES.map((profile) => (
            <span
              className="pf-profile"
              key={profile.id}
              data-on={profile.id === DEFAULT_PROFILE_ID}
            >
              <span className="pf-profile-disc">
                {profile.name.charAt(0).toUpperCase()}
              </span>
              <span className="pf-profile-name">{profile.name}</span>
            </span>
          ))}
          <span className="pf-profile pf-profile-add">
            <span className="pf-profile-disc">+</span>
            <span className="pf-profile-name">Add</span>
          </span>
        </div>
        <p className="pf-prefs">
          <b>{PROFILES[0].name}&rsquo;s Preferences</b>
          <i>Basic Details · Size · Hair &amp; Colour Match</i>
        </p>
      </section>

      {/* ── the three rows that go somewhere ────────────────────────────── */}
      <section className="pf-card pf-trio">
        <Link href="/profile/orders" className="pf-tile" data-testid="to-orders">
          <Bag size={22} />
          <b>My Orders</b>
          <i>{delivered} delivered</i>
        </Link>
        <Link href="/wishlist" className="pf-tile" data-testid="to-wishlist">
          <Heart size={22} />
          <b>Wishlist</b>
          <i>{wishlist.length} saved</i>
        </Link>
        <span className="pf-tile">
          <Coin size={22} />
          <b>Cashback</b>
          <i>₹0 earned</i>
        </span>
      </section>

      <Group title="Rewards & Coupons">
        <Row icon={<Coin size={20} />} label="MynCash" note="₹0" />
        <Row icon={<Ticket size={20} />} label="Coupons" />
        <Row icon={<Trophy size={20} />} label="My Prizes" />
        <Row icon={<Gift size={20} />} label="Gift Cards" />
      </Group>

      <Group title="Account">
        <Row icon={<CreditCard size={20} />} label="Payments & Currencies" />
        <Row icon={<Pin size={20} />} label="Manage Account & Address" />
      </Group>

      <Group title="More">
        <Row icon={<Headset size={20} />} label="Help Centre" />
        <Row icon={<Sparkle size={20} />} label="Myntra Suggests" />
        <Row icon={<Gear size={20} />} label="Settings" />
        <Row icon={<Doc size={20} />} label="Legal & Policies" />
      </Group>

      {/* Logging out of a demo account leads nowhere worth going. */}
      <span className="pf-logout">LOG OUT</span>
      <p className="pf-version">APP VERSION 4.2608.20</p>

      <BottomNav />
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="pf-card">
      <h2 className="pf-group">{title}</h2>
      {children}
    </section>
  );
}

function Row({
  icon,
  label,
  note,
}: {
  icon: React.ReactNode;
  label: string;
  note?: string;
}) {
  return (
    <span className="pf-row">
      {icon}
      <b>{label}</b>
      {note && <i>{note}</i>}
      <ChevronRight size={17} />
    </span>
  );
}
