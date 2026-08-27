"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store/AppStore";
import { bagTotal, FlowCta, FlowHeader, money } from "./parts";
import { CreditCard, Truck, Wallet } from "@/components/pdp/icons";

/**
 * `/checkout/payment` — mock methods, no processing (`architectureplan.md` §5).
 *
 * The button is where the loop is armed: `placeOrder()` empties the bag into
 * the wardrobe, and because the wardrobe is a selector over orders rather than
 * a table, the garment is an anchor on the very next PDP with nothing else
 * called (`edgecase.md` §8.3).
 */
const METHODS = [
  { id: "cod", label: "Cash on Delivery", note: "Pay when it arrives", Glyph: Truck },
  { id: "upi", label: "UPI", note: "Pay by any UPI app", Glyph: Wallet },
  { id: "card", label: "Credit / Debit Card", note: "Visa, Mastercard, RuPay", Glyph: CreditCard },
] as const;

export function PaymentScreen() {
  const { bag, placeOrder } = useStore();
  const router = useRouter();
  const [method, setMethod] = useState<string>("cod");
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    if (bag.length === 0 && !placing) router.replace("/bag");
  }, [bag.length, placing, router]);

  return (
    <div className="flow" data-testid="payment">
      <FlowHeader title="Payment" step={2} />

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
        label={`Pay ${money(bagTotal(bag))}`}
        testId="pay"
        onClick={() => {
          setPlacing(true);
          const orderId = placeOrder();
          router.push(`/order/${orderId}`);
        }}
      />
    </div>
  );
}
