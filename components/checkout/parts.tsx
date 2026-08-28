"use client";

import Link from "next/link";
import { useBack } from "@/lib/useBack";
import { getProduct } from "@/data/products";
import type { BagLine } from "@/lib/store/AppStore";
import { PLATFORM_FEE } from "@/lib/store/pricing";
import { ArrowLeft } from "@/components/pdp/icons";

/**
 * The furniture the four checkout screens share (`architectureplan.md` §5).
 *
 * Bag → address → payment → confirmation is one flow with one header and one
 * price block, and three copies of a price block is how one of them ends up
 * disagreeing with the others in front of the room.
 */

const STEPS = ["Bag", "Address", "Payment"] as const;

export function FlowHeader({
  title,
  step,
  note,
}: {
  title: string;
  /** 0-based index into Bag · Address · Payment, or -1 once the order exists. */
  step: number;
  /** The green line under the title on `Review Order` — *"You're saving ₹X"*
   *  (`reference-capture.md` §27). It sits in the header, not in the page. */
  note?: string;
}) {
  const goBack = useBack();
  return (
    <header className="flow-head">
      <div className="flow-head-row">
        <button
          type="button"
          className="flow-back"
          aria-label="Back"
          onClick={goBack}
        >
          <ArrowLeft size={21} />
        </button>
        <span className="flow-title-stack">
          <h1 className="flow-title">{title}</h1>
          {note && (
            <span className="flow-note" data-testid="flow-note">
              {note}
            </span>
          )}
        </span>
      </div>
      {step >= 0 && (
        <div className="steps" aria-hidden="true">
          {STEPS.map((label, index) => (
            <span className="step" key={label} data-on={index <= step}>
              {label}
            </span>
          ))}
        </div>
      )}
    </header>
  );
}

export function money(value: number): string {
  return `₹${value.toLocaleString("en-IN")}`;
}

/**
 * `PRICE DETAILS`. Every number is computed from the bag — nothing here is
 * authored, so the total on this block and the total on the button can never
 * disagree.
 */
export function PriceDetails({ lines }: { lines: BagLine[] }) {
  const items = lines.reduce((total, line) => total + line.qty, 0);
  let mrp = 0;
  let payable = 0;
  for (const line of lines) {
    const product = getProduct(line.productId);
    if (!product) continue;
    mrp += product.mrp * line.qty;
    payable += product.price * line.qty;
  }
  const total = payable + PLATFORM_FEE;

  return (
    <section className="prices" data-testid="price-details">
      <h2 className="prices-title">
        Price Details ({items} {items === 1 ? "Item" : "Items"})
      </h2>
      <dl className="prices-list">
        <div className="prices-row">
          <dt>Total MRP</dt>
          <dd>{money(mrp)}</dd>
        </div>
        <div className="prices-row">
          <dt>Discount on MRP</dt>
          <dd className="prices-off">-{money(mrp - payable)}</dd>
        </div>
        <div className="prices-row">
          <dt>Platform Fee</dt>
          <dd>{money(PLATFORM_FEE)}</dd>
        </div>
        <div className="prices-row">
          <dt>Shipping Fee</dt>
          <dd className="prices-free">FREE</dd>
        </div>
      </dl>
      <div className="prices-total">
        <span>Total Amount</span>
        <span data-testid="total-amount">{money(total)}</span>
      </div>
    </section>
  );
}

export function bagTotal(lines: BagLine[]): number {
  return (
    lines.reduce((total, line) => {
      const product = getProduct(line.productId);
      return product ? total + product.price * line.qty : total;
    }, 0) + PLATFORM_FEE
  );
}

/** The pink full-width button every screen in the flow ends on. */
export function FlowCta({
  label,
  amount,
  href,
  onClick,
  testId,
  above,
  plain = false,
}: {
  label: string;
  amount?: number;
  href?: string;
  onClick?: () => void;
  testId?: string;
  /** Pinned above the button, inside the same foot — `Review Order` puts its
   *  payment-method row there (`reference-capture.md` §27). */
  above?: React.ReactNode;
  /** Title case rather than Myntra's usual upper. `Confirm & Pay ₹1,613` is
   *  title case in the capture; `PLACE ORDER` is not. */
  plain?: boolean;
}) {
  const body = (
    <>
      {amount !== undefined && <span className="flow-cta-amount">{money(amount)}</span>}
      <span className="flow-cta-label">{label}</span>
    </>
  );
  return (
    <div className="flow-foot" data-plain={plain}>
      {above}
      {href ? (
        <Link href={href} className="flow-cta" data-testid={testId}>
          {body}
        </Link>
      ) : (
        <button type="button" className="flow-cta" onClick={onClick} data-testid={testId}>
          {body}
        </button>
      )}
    </div>
  );
}
