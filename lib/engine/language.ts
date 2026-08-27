/**
 * Names and numbers — the two places a generated sentence gives itself away.
 *
 * Kept apart from `verdict.ts` because `evals.md` §4.4 tests the number rules
 * directly, case by case, and because the naming rules in `edgecase.md` §6.4 are
 * about the shopper's vocabulary rather than about the engine's logic.
 */

import { EPOCH, monthsSinceEpoch } from "@/data/epoch";
import type { GarmentType, Product } from "@/data/types";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const EPOCH_YEAR = new Date(Date.parse(EPOCH)).getUTCFullYear();

/**
 * "bought in April", or "bought in June 2024" once the year stops being obvious.
 * The year comes from the fixed epoch, never from the clock (`edgecase.md` §9).
 */
export function monthOf(iso: string): string {
  const date = new Date(Date.parse(iso));
  const month = MONTHS[date.getUTCMonth()];
  const year = date.getUTCFullYear();
  return year === EPOCH_YEAR ? month : `${month} ${year}`;
}

export function monthsAgo(iso: string): number {
  return monthsSinceEpoch(iso);
}

/**
 * The shopper's word for the garment, not the catalogue's.
 * "HRX by Hrithik Roshan" is how Myntra lists the brand; "HRX" is how anyone
 * describes the tee in their drawer.
 */
export function shortBrand(brand: string): string {
  return brand.replace(/\s+by\s+.*$/i, "").replace(/[.,]\s*$/, "").trim();
}

/** How the shopper would say the type: a tee is a tee, never a "tshirt". */
export const TYPE_NOUN: Record<GarmentType, string> = {
  jeans: "jeans",
  tshirt: "tee",
  shirt: "shirt",
  sweatshirt: "sweatshirt",
  hoodie: "hoodie",
  trackpants: "track pants",
  kurta: "kurta",
  "non-apparel": "item",
};

/** The invite's object: "Own **a pair of jeans**? Tap it and we'll compare." */
export const TYPE_INVITE: Record<GarmentType, string> = {
  jeans: "a pair of jeans",
  tshirt: "a T-shirt",
  shirt: "a shirt",
  sweatshirt: "a sweatshirt",
  hoodie: "a hoodie",
  trackpants: "a pair of track pants",
  kurta: "a kurta",
  "non-apparel": "something like this",
};

/**
 * A model number, when the listing carries one — "Levis Men **511** Slim Fit"
 * becomes "Levis 511", which is what the shopper calls those jeans
 * (`architectureplan.md` §8.1 writes the sentence that way).
 *
 * Deliberately narrow: a bare three- or four-digit token, not one glued to
 * letters or a slash, so "3-Striped" and "BT3301/30" are left alone.
 */
function modelNumber(name: string): string | null {
  const match = name.match(/(?:^|\s)(\d{3,4})(?=\s|$)/);
  return match ? match[1] : null;
}

/**
 * The short anchor name. **The full listing title never appears in a sentence**
 * (`edgecase.md` §6.4) — real titles run to "The Pant Project Men Indigo Blue
 * Slim Fit Stretchable Cotton Jeans", which no shopper has ever said aloud.
 */
export function shortName(product: Product): string {
  const model = modelNumber(product.name);
  const brand = shortBrand(product.brand);
  const noun = TYPE_NOUN[product.garmentType];
  return [brand, model, noun].filter(Boolean).join(" ");
}

/* ------------------------------------------------------------------ *
 * Numbers — `edgecase.md` §6.3, `evals.md` §4.4
 * ------------------------------------------------------------------ */

/**
 * Percentages round to the nearest 5, **downward** — settled by Arvind on
 * 28 Aug.
 *
 * Two rules in one line. Rounding to 5 at all is because "18.7% lighter" is
 * spurious precision, and spurious precision reads as a specification claim —
 * the exact thing the relative framing exists to avoid (`problemstatement.md`
 * §12.2).
 *
 * Rounding *down* rather than to the nearest is because this number appears on
 * a seller's own listing. Every figure is then a floor — *at least* this much
 * lighter — and the feature can never be caught overstating a difference in its
 * own favour. The nearest-5 rule would have printed a true 23.0% as
 * "25% lighter", which is a quarter more than the garment actually is. The cost
 * is the other end: a genuine 24.9% understates as 20%. That is the right side
 * to be wrong on, and *"that is a conservative floor"* answers a sceptical room
 * better than *"that is the nearest five"* does.
 *
 * `evals.md` §4.4's worked example (20.8% → 20%) is satisfied either way, which
 * is why the document never decided this and a person had to.
 */
export function formatPercent(magnitude: number): string {
  const floored = Math.floor(Math.abs(magnitude) / 5) * 5;
  return `${floored}%`;
}

const MULTIPLE_WORDS: Record<number, string> = {
  2: "twice",
  3: "three times",
  4: "four times",
  5: "five times",
};

const FRACTION_WORDS: Record<number, string> = {
  2: "half",
  3: "a third of",
  4: "a quarter of",
};

/**
 * Ratios. The rule reads oddly until you line up `evals.md` §4.4:
 * 2.1× → "twice", 3.0× → "three times", but 2.6× → "2.5 times". It is not a
 * threshold at 2.5 — it is that **whole multiples have words and awkward ones
 * do not**. Round to the nearest half; a whole number gets its word, anything
 * else gets a numeral.
 */
export function formatMultiple(ratio: number): string {
  const half = Math.round(ratio * 2) / 2;
  if (Number.isInteger(half) && MULTIPLE_WORDS[half]) return MULTIPLE_WORDS[half];
  if (half === 1.5) return "half again";
  return `${half} times`;
}

/** The reciprocal direction: 2× less stretch is "half the stretch". */
export function formatFraction(ratio: number): string | null {
  const inverse = Math.round((1 / ratio) * 2) / 2;
  if (Number.isInteger(inverse) && FRACTION_WORDS[inverse]) return FRACTION_WORDS[inverse];
  return null;
}

export function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
