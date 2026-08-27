"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/lib/store/AppStore";
import { SHIPPING_ADDRESS } from "@/data/user";
import { bagTotal, FlowCta, FlowHeader } from "./parts";

/**
 * `/checkout/address` — prefilled, editable in shape only, mock
 * (`architectureplan.md` §5).
 *
 * The card carries the name and street line the rest of the artefact already
 * carries, and no more. Pincode and phone are deliberately absent: the
 * reference screenshots hold a real account's data and it never leaves this
 * machine, and completing a real address with invented digits reads worse than
 * showing less of it. See `data/user.ts`.
 */
export function AddressScreen() {
  const { bag } = useStore();
  const router = useRouter();

  // Arriving here with an empty bag means a refresh reset the session. There is
  // nothing to address, so the flow returns to the bag rather than showing a
  // checkout for nothing.
  useEffect(() => {
    if (bag.length === 0) router.replace("/bag");
  }, [bag.length, router]);

  return (
    <div className="flow" data-testid="address">
      <FlowHeader title="Select Delivery Address" step={1} />

      <section className="addr">
        <div className="addr-card" data-on="true">
          <span className="addr-tag">HOME</span>
          <p className="addr-name">{SHIPPING_ADDRESS.name}</p>
          <p className="addr-line">{SHIPPING_ADDRESS.line}</p>
          <p className="addr-note">Pay on delivery available</p>
          <div className="addr-actions">
            <span className="addr-action">Edit</span>
            <span className="addr-action">Remove</span>
          </div>
        </div>
        <p className="addr-add">+ Add New Address</p>
      </section>

      <FlowCta
        label="Continue"
        amount={bagTotal(bag)}
        href="/checkout/payment"
        testId="continue-to-payment"
      />
    </div>
  );
}
