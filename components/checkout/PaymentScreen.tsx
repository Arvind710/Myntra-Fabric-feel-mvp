"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store/AppStore";
import { bagTotal, FlowCta, FlowHeader, money } from "./parts";
import { CreditCard, Truck, Wallet } from "@/components/pdp/icons";

/**
 * `/checkout/payment` — mock methods, no processing (`architectureplan.md` §5).
 *
 * The button is where the loop is armed: placing the order puts the garment in
 * the wardrobe, and because the wardrobe is a selector over orders rather than
 * a table, it is an anchor on the very next PDP with nothing else called
 * (`edgecase.md` §8.3).
 *
 * **Two paths end here.** The bag flow pays for the bag; Buy Now
 * (`reference-capture.md` §27) pays for one garment and leaves the bag exactly
 * as it was. `buyNow` says which, and it comes off the URL rather than off the
 * store — a Buy Now abandoned at `Review Order` leaves its line in place, so a
 * screen that guessed would eventually charge for the wrong thing.
 */
const METHODS = [
  { id: "cod", label: "Cash on Delivery", note: "Pay when it arrives", Glyph: Truck },
  { id: "upi", label: "UPI", note: "Pay by any UPI app", Glyph: Wallet },
  { id: "card", label: "Credit / Debit Card", note: "Visa, Mastercard, RuPay", Glyph: CreditCard },
] as const;

export function PaymentScreen({ buyNow = false }: { buyNow?: boolean }) {
  const store = useStore();
  const { bag, placeOrder, placeBuyNow } = store;
  const router = useRouter();
  const [method, setMethod] = useState<string>("cod");
  const [placing, setPlacing] = useState(false);

  const lines = buyNow ? (store.buyNow ? [store.buyNow] : []) : bag;

  useEffect(() => {
    /* Nothing to pay for — an empty bag, or a Buy Now line that a refresh
       cleared (the session is in memory by design). Back to where that basket
       lives rather than onto a screen with a ₹0 button. */
    if (lines.length === 0 && !placing) router.replace(buyNow ? "/" : "/bag");
  }, [lines.length, placing, buyNow, router]);

  return (
    <div className="flow" data-testid="payment">
      {/* Buy Now is not a step in Bag · Address · Payment, so it draws no
          stepper — three steps on a one-screen path is a lie about where the
          shopper is (`edgecase.md` §11a). */}
      <FlowHeader title="Payment" step={buyNow ? -1 : 2} />

      <section className="pay">
        <h2 className="pay-title">Choose a payment method</h2>
        {METHODS.map(({ id, label, note, Glyph }) => (
          <button
            key={id}
            type="button"
            className="pay-method"
            data-on={id === method}
            onClick={() => setMethod(id)}
          >
            <span className="pay-radio" aria-hidden="true" />
            <Glyph size={22} />
            <span className="pay-body">
              <b>{label}</b>
              <i>{note}</i>
            </span>
          </button>
        ))}
      </section>

      <p className="pay-safe">Safe and secure payments. 100% Authentic products.</p>

      <FlowCta
        label={`Pay ${money(bagTotal(lines))}`}
        testId="pay"
        onClick={() => {
          setPlacing(true);
          const orderId = buyNow ? placeBuyNow() : placeOrder();
          if (orderId) router.push(`/order/${orderId}`);
        }}
      />
    </div>
  );
}
