"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store/AppStore";
import { getProduct } from "@/data/products";
import { SHIPPING_ADDRESS } from "@/data/user";
import { DELIVERY_DAY } from "@/lib/dates";
import { couponFor, PLATFORM_FEE } from "@/lib/store/pricing";
import { FlowCta, FlowHeader, money } from "./parts";
import { ChevronRight, Pin, Tag, Wallet } from "@/components/pdp/icons";

/**
 * `/checkout/review` — **Review Order**, the whole of Buy Now
 * (`reference-capture.md` §27).
 *
 * It is one screen, not a flow, and the single most important thing about it is
 * what is *not* on it: **the bag**. The captured frames show a bag badge of 6
 * beside a Review Order carrying one garment and a `Total MRP` equal to that
 * garment's MRP alone. Before this screen existed, Buy Now appended to the bag
 * and jumped to the address step, so tapping it on a ₹679 pair of jeans with a
 * tee already in the bag placed an order for both — and never showed a screen
 * that said so.
 *
 * ### Every number here is derived, and they are one arithmetic
 *
 * MRP, discount, platform fee and total all come from the same garment, so the
 * header's *"You're saving"*, the price card's, and the amount on the button
 * cannot disagree. The coupon is derived the way the PDP's MEGA DEAL bank offer
 * is (`lib/store/pricing.ts`) — the captured code is a personalised campaign off
 * a real account, so what is reproduced is the shape.
 *
 * ### What is a mark, and why
 *
 * `Change Address`, `All Offers` and `Know More` each lead to a screen this
 * artefact does not build, and `architectureplan.md` §5 forbids an
 * inert-but-clickable control. **`Select` and `Confirm & Pay` both open the
 * payment screen**, which is what the real app does (Arvind, 28 Aug).
 */
export function ReviewOrderScreen() {
  const { buyNow } = useStore();
  const router = useRouter();
  const [applied, setApplied] = useState(false);

  const product = buyNow ? getProduct(buyNow.productId) : undefined;

  useEffect(() => {
    /* A refresh clears the session by design (`lib/store/AppStore.tsx`), so
       there is nothing to review. Home, rather than an empty screen. */
    if (!product) router.replace("/");
  }, [product, router]);

  if (!buyNow || !product) return null;

  const coupon = couponFor(product.price);
  const discount = product.mrp - product.price;
  const saving = discount + (applied ? coupon.amount : 0);
  const total = product.price + PLATFORM_FEE - (applied ? coupon.amount : 0);

  return (
    <div className="flow" data-testid="review-order">
      {/* No stepper: this is not a step in Bag · Address · Payment. */}
      <FlowHeader
        title="Review Order"
        step={-1}
        note={`You're saving ${money(saving)}`}
      />

      <h2 className="rv-label">
        <Pin size={17} /> Delivery Details
      </h2>
      <section className="rv-card" data-testid="review-address">
        <div className="rv-address">
          <p className="rv-address-line">
            <b>{SHIPPING_ADDRESS.name}</b> {SHIPPING_ADDRESS.line}
          </p>
          <span className="rv-change" data-inert="true">
            Change Address <ChevronRight size={15} />
          </span>
        </div>
        <div className="rv-item" data-testid="review-item">
          <Image
            src={product.images[0]}
            alt=""
            width={56}
            height={70}
            sizes="56px"
          />
          <span className="rv-item-body">
            <b>Delivery by {DELIVERY_DAY}</b>
            <i>Size: {buyNow.size}</i>
          </span>
        </div>
      </section>

      <h2 className="rv-label">
        <Tag size={17} /> Coupons &amp; Bank Offers
      </h2>
      <section className="rv-card rv-coupon" data-testid="review-coupon">
        <div className="rv-coupon-row">
          <span className="rv-coupon-body">
            <b>
              Save {money(coupon.amount)} with {coupon.code}
            </b>
            <i>
              10% off upto Rs. {coupon.amount} on minimum purchase of Rs.{" "}
              {coupon.minimum}
            </i>
          </span>
          <button
            type="button"
            className="rv-apply"
            data-on={applied}
            onClick={() => setApplied((on) => !on)}
            data-testid="review-apply"
          >
            {applied ? "Applied" : "Apply"}
          </button>
        </div>
        <span className="rv-all-offers" data-inert="true">
          All Offers <ChevronRight size={15} />
        </span>
      </section>

      <h2 className="rv-label">
        <Tag size={17} /> Price Details
      </h2>
      <section className="rv-card" data-testid="price-details">
        <dl className="prices-list">
          <div className="prices-row">
            <dt>Total MRP</dt>
            <dd>{money(product.mrp)}</dd>
          </div>
          <div className="prices-row">
            <dt>Discount on MRP</dt>
            <dd className="prices-off">-{money(discount)}</dd>
          </div>
          {applied && (
            <div className="prices-row" data-testid="review-coupon-row">
              <dt>Coupon {coupon.code}</dt>
              <dd className="prices-off">-{money(coupon.amount)}</dd>
            </div>
          )}
          <div className="prices-row">
            <dt>
              Platform Fee <span className="rv-know" data-inert="true">Know More</span>
            </dt>
            <dd>{money(PLATFORM_FEE)}</dd>
          </div>
        </dl>
        <div className="prices-total">
          <span>Total Amount</span>
          <span data-testid="total-amount">{money(total)}</span>
        </div>
        <p className="rv-saving">You&apos;re Saving {money(saving)}</p>
      </section>

      <FlowCta
        label={`Confirm & Pay ${money(total)}`}
        testId="review-confirm"
        plain
        onClick={() => router.push("/checkout/payment?buy=now")}
        above={
          <div className="rv-pay">
            <span className="rv-pay-glyph">
              <Wallet size={20} />
            </span>
            <span className="rv-pay-label">Choose payment method</span>
            {/* The same destination as the button beneath it — Myntra sends
                both here, and two controls that promise the same thing should
                keep the promise the same way. */}
            <button
              type="button"
              className="rv-select"
              onClick={() => router.push("/checkout/payment?buy=now")}
              data-testid="review-select"
            >
              Select
            </button>
          </div>
        }
      />
    </div>
  );
}
