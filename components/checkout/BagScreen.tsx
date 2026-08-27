"use client";

import Image from "next/image";
import Link from "next/link";
import { BottomNav } from "@/components/shell/BottomNav";
import { useStore } from "@/lib/store/AppStore";
import { getProduct } from "@/data/products";
import { listingName } from "@/lib/listing";
import { SHIPPING_ADDRESS } from "@/data/user";
import { bagTotal, FlowCta, FlowHeader, money, PriceDetails } from "./parts";
import { Minus, Pin, Plus, Trash } from "@/components/pdp/icons";

/**
 * `/bag` (`architectureplan.md` §5).
 *
 * The bag is a tab, so it keeps the bottom bar — unlike address and payment,
 * which are a flow and drop it. Empty is the state it opens in during a cold
 * run, so it is built first-class rather than as a fallback.
 */
export function BagScreen() {
  const { bag, setQty, removeFromBag } = useStore();

  if (bag.length === 0) {
    return (
      <div className="flow flow-tabbed" data-testid="bag">
        <FlowHeader title="Bag" step={0} />
        <div className="empty" data-testid="bag-empty">
          <p className="empty-title">Hey, it feels so light!</p>
          <p className="empty-body">
            There is nothing in your bag. Let&rsquo;s add some items.
          </p>
          <Link href="/" className="empty-cta">
            Continue Shopping
          </Link>
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="flow flow-tabbed" data-testid="bag">
      <FlowHeader title="Bag" step={0} />

      <div className="flow-address">
        <Pin size={16} />
        <span>
          Deliver to <b>{SHIPPING_ADDRESS.name}</b> - {SHIPPING_ADDRESS.line}
        </span>
      </div>

      <section className="lines">
        {bag.map((line) => {
          const product = getProduct(line.productId);
          if (!product) return null;
          return (
            <article className="line" key={`${line.productId}-${line.size}`}>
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
                  <s>{money(product.mrp)}</s>
                  <em>{product.discountPct}% OFF</em>
                </p>
                <p className="line-eta">Delivery by Tomorrow</p>
              </div>
              <div className="line-actions">
                <button
                  type="button"
                  className="line-step"
                  aria-label="Decrease quantity"
                  onClick={() => setQty(line.productId, line.size, line.qty - 1)}
                >
                  <Minus size={14} />
                </button>
                <span className="line-qty">{line.qty}</span>
                <button
                  type="button"
                  className="line-step"
                  aria-label="Increase quantity"
                  onClick={() => setQty(line.productId, line.size, line.qty + 1)}
                >
                  <Plus size={14} />
                </button>
                <button
                  type="button"
                  className="line-remove"
                  aria-label="Remove from bag"
                  onClick={() => removeFromBag(line.productId, line.size)}
                >
                  <Trash size={15} />
                </button>
              </div>
            </article>
          );
        })}
      </section>

      <PriceDetails lines={bag} />

      <FlowCta
        label="Place Order"
        amount={bagTotal(bag)}
        href="/checkout/address"
        testId="place-order"
      />
      <BottomNav />
    </div>
  );
}
