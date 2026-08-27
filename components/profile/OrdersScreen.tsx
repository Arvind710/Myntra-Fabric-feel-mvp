"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BottomNav } from "@/components/shell/BottomNav";
import { OverlayCard } from "@/components/shell/ProductCard";
import { useStore } from "@/lib/store/AppStore";
import { getProduct, isShoppable, SHOPPABLE } from "@/data/products";
import { listingName } from "@/lib/listing";
import { isReturnWindowClosed, longDate, returnWindowClosed } from "@/lib/dates";
import { getProfile } from "@/data/user";
import { ELIGIBLE_STATUSES, ORDER_STATUS_LABEL } from "@/data/types";
import type { Order, OrderStatus, Product } from "@/data/types";
import {
  ArrowLeft,
  Bag,
  CheckCircle,
  ChevronRight,
  Cross,
  Filter,
  Return,
  Search,
  Star,
  Truck,
} from "@/components/pdp/icons";

/**
 * `/profile/orders` — **the wardrobe, made visible** (`reference-capture.md`
 * §17, `implementationplan.md` §8).
 *
 * This is the screen that proves the feature's reference set already exists.
 * Every clause of the anchor rule is legible on it without a word of
 * explanation:
 *
 * - **`Delivered` and `Delivered (Replacement)` are green; `Cancelled` and
 *   `Refund Credited` are not.** That is Myntra's own status vocabulary, and
 *   the eligibility filter is a subset of it — `context.md` §3's exclusion of
 *   returns needs no new data because returns are already first-class here
 * - **`Who is this purchased for?`** is on every order, because it is on every
 *   order in the real app (§18). The DEMO-CRITICAL attribution filter is not a
 *   heuristic we invented; it is a field Myntra already populates
 * - **The review strip** — *"Review & get a chance to win MynCash!"* — is the
 *   `reviewed` memory-strength signal, observable rather than assumed
 *
 * The returned HRX skinny jeans are on this screen and are **not** an anchor
 * anywhere, which eval E5 asserts. Nothing filters them out at the last step:
 * the wardrobe is a selector over this same list and a refund-credited order
 * never enters it (`data/orders.ts`).
 *
 * The beard trimmer is here too, and it is the only card with nothing to tap.
 * The storefront sells apparel; the history remembers everything.
 */
export function OrdersScreen() {
  const { orders } = useStore();
  const router = useRouter();

  // Newest first, ties broken by id so the list is stable across renders and
  // identical on the server and the client.
  const sorted = [...orders].sort(
    (a, b) =>
      Date.parse(b.orderedAt) - Date.parse(a.orderedAt) || a.id.localeCompare(b.id),
  );

  const suggestions = SHOPPABLE.slice(2, 8);

  return (
    <div className="pf" data-testid="orders">
      <header className="pf-head">
        <button
          type="button"
          className="pf-back"
          aria-label="Back"
          onClick={() => router.back()}
        >
          <ArrowLeft size={21} />
        </button>
        <h1 className="pf-head-title">My Orders</h1>
        <Link href="/bag" className="pf-head-icon" aria-label="Bag">
          <Bag size={21} />
        </Link>
      </header>

      {/* Searching and filtering an order list are screens this artefact does
          not build, so both are marks (`architectureplan.md` §5). */}
      <div className="od-tools">
        <span className="od-search">
          <Search size={17} /> Search
        </span>
        <span className="od-filters">
          <Filter size={16} /> Filters
        </span>
      </div>

      <p className="od-promo">
        <Star size={13} /> Get up to ₹500 back as MynCash on every delivered order
      </p>

      <section className="module od-rail">
        <h2 className="module-title">Frequently bought by shoppers like you</h2>
        <div className="rail">
          {suggestions.map((product) => (
            <OverlayCard product={product} key={product.id} />
          ))}
        </div>
      </section>

      <div className="od-list" data-testid="orders-list">
        {sorted.map((order) => (
          <OrderCard order={order} key={order.id} />
        ))}
      </div>

      <BottomNav />
    </div>
  );
}

/**
 * One order: the status header Myntra writes, the item beneath it, the return
 * window, the review invitation, and who it was bought for.
 */
function OrderCard({ order }: { order: Order }) {
  const product = getProduct(order.productId);
  if (!product) return null;

  const held = ELIGIBLE_STATUSES.has(order.status);
  const profile = getProfile(order.purchasedFor);

  return (
    <article className="od-card" data-testid="order-card" data-status={order.status}>
      <header className="od-status" data-eligible={held}>
        <StatusIcon status={order.status} />
        <span className="od-status-text">
          <b>{ORDER_STATUS_LABEL[order.status]}</b>
          <i>{statusNote(order)}</i>
        </span>
      </header>

      <ItemRow product={product} order={order} />

      {held && isReturnWindowClosed(order.orderedAt) && (
        <p className="od-window">
          <Cross size={13} /> Exchange/Return window closed on{" "}
          {returnWindowClosed(order.orderedAt)}
        </p>
      )}

      {held && !order.reviewed && (
        <div className="od-review">
          <span className="od-stars" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((index) => (
              <Star key={index} size={17} />
            ))}
          </span>
          <span>Review &amp; get a chance to win MynCash!</span>
        </div>
      )}

      {/*
       * ★ §18 — the finding that most improves the design.
       *
       * Myntra already attributes each order to a named person, with sizes and
       * preferences attached. The engine's `purchasedFor === activeProfile`
       * clause is a filter over a field that is already here, which is why the
       * gift case needs no heuristic and why the reference set is further from
       * a competitor's reach than a purchase log would be.
       *
       * A mark, not a control: re-attributing a delivered order rewrites the
       * wardrobe two screens away, and adding a profile is a screen this
       * artefact does not build.
       */}
      <div className="od-for" data-testid="order-purchased-for">
        <span className="od-for-q">Who is this purchased for?</span>
        <span className="od-for-pills">
          <span className="od-pill od-pill-on">{profile?.name ?? "—"}</span>
          <span className="od-pill">Add Profile</span>
        </span>
      </div>
    </article>
  );
}

function ItemRow({ product, order }: { product: Product; order: Order }) {
  const body = (
    <>
      <span className="od-shot">
        <Image src={product.images[0]} alt="" width={68} height={90} sizes="68px" />
      </span>
      <span className="od-item-body">
        <b>{product.brand}</b>
        <i>{listingName(product)}</i>
        <em>Size: {order.size}</em>
      </span>
      {isShoppable(product) && <ChevronRight size={18} />}
    </>
  );

  // The trimmer has no product page (`data/products.ts`, SHOPPABLE), so its row
  // is not a link. An order you cannot reopen is better than a tap that 404s.
  return isShoppable(product) ? (
    <Link href={`/p/${product.id}`} className="od-item" data-testid="order-item">
      {body}
    </Link>
  ) : (
    <div className="od-item" data-testid="order-item" data-inert="true">
      {body}
    </div>
  );
}

/** The line under the status, in Myntra's voice (`reference-capture.md` §17). */
function statusNote(order: Order): string {
  switch (order.status) {
    case "delivered":
    case "delivered-replacement":
      return `On ${longDate(order.orderedAt)}`;
    case "cancelled":
      return "As per your request";
    case "refund-credited":
      return "Your refund for the return has been processed";
    case "in-transit":
      return "Arriving soon";
  }
}

function StatusIcon({ status }: { status: OrderStatus }) {
  if (status === "refund-credited") return <Return size={18} />;
  if (status === "cancelled") return <Cross size={18} />;
  if (status === "in-transit") return <Truck size={18} />;
  return <CheckCircle size={18} />;
}
