"use client";

import Image from "next/image";
import Link from "next/link";
import { useStore } from "@/lib/store/AppStore";
import { getProduct } from "@/data/products";
import { getProfile } from "@/data/user";
import { listingName } from "@/lib/listing";
import { PLATFORM_FEE } from "@/lib/store/pricing";
import { FlowHeader, money } from "./parts";
import { CheckCircle } from "@/components/pdp/icons";

/**
 * `/order/[orderId]` — confirmation (`architectureplan.md` §5).
 *
 * It reads the order back out of the store rather than being handed it, which
 * is the same read the PDP does. If it is not there the session was refreshed —
 * state is in memory on purpose, so the rehearsed path always starts from the
 * seeded world — and the screen says so plainly instead of rendering an empty
 * order.
 *
 * The card names **who it was purchased for**. That is Myntra's own field
 * (`reference-capture.md` §18) and it is the field the whole attribution filter
 * turns on, so the moment the loop puts a garment in the wardrobe, the screen
 * that put it there says whose wardrobe it went into.
 */
export function OrderScreen({ orderId }: { orderId: string }) {
  const { findOrder } = useStore();
  const lines = findOrder(orderId);

  if (!lines) {
    return (
      <div className="flow" data-testid="order">
        <FlowHeader title="Order" step={-1} />
        <div className="empty">
          <p className="empty-title">No order to show</p>
          <p className="empty-body">
            This session starts fresh each time it is opened, so an order placed
            in an earlier one is not here.
          </p>
          <Link href="/" className="empty-cta">
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  // The same arithmetic the price block did, so the two screens agree.
  const total =
    lines.reduce((sum, line) => {
      const product = getProduct(line.productId);
      return product ? sum + product.price : sum;
    }, 0) + PLATFORM_FEE;
  const forWhom = getProfile(lines[0].purchasedFor);

  return (
    <div className="flow" data-testid="order">
      <FlowHeader title="Order Confirmed" step={-1} />

      <section className="placed">
        <span className="placed-tick">
          <CheckCircle size={44} />
        </span>
        <p className="placed-title">Order Placed</p>
        <p className="placed-note">
          Order <b data-testid="order-id">{orderId}</b> · Arriving by Tomorrow
        </p>
      </section>

      <section className="lines">
        {lines.map((line) => {
          const product = getProduct(line.productId);
          if (!product) return null;
          return (
            <article className="line" key={line.id}>
              <Link href={`/p/${product.id}`} className="line-shot">
                <Image
                  src={product.images[0]}
                  alt=""
                  width={84}
                  height={112}
                  sizes="84px"
                />
              </Link>
              <div className="line-body">
                <p className="line-brand">{product.brand}</p>
                <p className="line-name">{listingName(product)}</p>
                <p className="line-meta">
                  <span className="line-pill">Size: {line.size}</span>
                </p>
                <p className="line-price">
                  <b>{money(product.price)}</b>
                </p>
              </div>
            </article>
          );
        })}
      </section>

      {forWhom && (
        <p className="placed-for" data-testid="purchased-for">
          Purchased for <b>{forWhom.name}</b>
        </p>
      )}

      <p className="placed-total">Paid {money(total)}</p>

      <div className="flow-foot">
        <Link href="/" className="flow-cta" data-testid="continue-shopping">
          <span className="flow-cta-label">Continue Shopping</span>
        </Link>
      </div>
    </div>
  );
}
