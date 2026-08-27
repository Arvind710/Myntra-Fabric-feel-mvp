/**
 * How a listing title renders on screen.
 *
 * Myntra's PDP title is **bold brand + regular name on one line**
 * (`reference-capture.md` §21), and the name does not repeat the brand: the
 * captured screen reads *"**The Pant Project** Men Indigo Blue Slim Fit
 * Stretchable Cotton Jeans"*, not *"The Pant Project The Pant Project Men…"*.
 *
 * The catalogue payload does not come that way. `Product.name` is the full
 * merchandising title and it usually starts with the brand — *"The Roadster
 * Lifestyle Co. Men Slim Fit Light Fade Stretchable Jeans"* against a `brand`
 * of *"Roadster"* — so something has to take the brand back off before it is
 * printed twice.
 *
 * Two rules, in order, because one of them is not enough:
 *
 * 1. Drop a literal brand prefix. Catches *"Wrangler Men Relaxed Fit…"*.
 * 2. Otherwise cut at the audience word. Catches the case rule 1 cannot —
 *    *"The Roadster Lifestyle Co."* is the brand's legal name and `brand` holds
 *    its short one, so no prefix matches, but every Myntra title names its
 *    audience and everything before that word is brand.
 *
 * This is the same shape of problem `shortName` solves for the *sentence*, and
 * deliberately not the same function: a title keeps the fit and the fabric words
 * a shopper is reading off the page, while a sentence keeps only what they would
 * say out loud.
 */

import type { Product } from "@/data/types";

const AUDIENCE = /\b(Men|Women|Unisex|Boys|Girls|Kids)\b/;

export function listingName(product: Product): string {
  const name = product.name.trim();
  const brand = product.brand.trim();

  if (brand && name.toLowerCase().startsWith(brand.toLowerCase())) {
    return name.slice(brand.length).trim();
  }

  const audience = name.match(AUDIENCE);
  if (audience?.index) return name.slice(audience.index).trim();

  return name;
}
