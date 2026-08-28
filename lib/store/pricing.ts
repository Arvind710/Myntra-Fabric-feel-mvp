/**
 * The one authored number in the checkout.
 *
 * Everything else on the price block is computed from the catalogue's own MRP
 * and price, so the only figure that could be wrong is this one — and it is
 * Myntra's, verbatim, in one place rather than repeated on three screens.
 */
export const PLATFORM_FEE = 20;

/**
 * The coupon on `Review Order`, derived rather than authored.
 *
 * The captured screen offers *"Save ₹150 with MISSEDYOU · 10% off upto Rs. 150
 * on minimum purchase of Rs. 1199"* (`reference-capture.md` §27). MISSEDYOU is a
 * personalised campaign code off a real account, so what is reproduced is the
 * **shape**, computed from the garment's own price the same way the PDP's MEGA
 * DEAL bank offer is: two numbers that cannot contradict each other because
 * there is only one of them.
 *
 * The minimum is set below the garment's own price on purpose. A coupon the
 * shopper cannot use is a worse thing to draw than no coupon at all, and this
 * is a demo of a fabric feature, not of a promotions engine.
 */
export const COUPON_RATE = 0.1;
export const COUPON_CAP = 150;
export const COUPON_CODE = "SAVE10";

export interface Coupon {
  code: string;
  /** Rupees off, rounded down to ₹10 so the card and the total always agree. */
  amount: number;
  /** The minimum spend the terms name. Always below `price`. */
  minimum: number;
}

export function couponFor(price: number): Coupon {
  const amount = Math.min(Math.floor((price * COUPON_RATE) / 10) * 10, COUPON_CAP);
  return {
    code: COUPON_CODE,
    amount,
    minimum: Math.floor((price * 0.75) / 100) * 100 - 1,
  };
}
