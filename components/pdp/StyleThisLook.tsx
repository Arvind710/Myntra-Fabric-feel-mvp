"use client";

import { useState } from "react";
import Image from "next/image";
import { PRODUCTS } from "@/data/products";
import { shortBrand } from "@/lib/engine/language";
import type { Product } from "@/data/types";

/**
 * `Style this Look` (`reference-capture.md` §21, captured in IMG_0583).
 *
 * Myntra's outfit builder: three Look tabs, a full-bleed styled shot, a floating
 * panel on the right that swipes through the other pieces, an `AI-Powered Look`
 * watermark, and a footer totalling the outfit behind a `Buy This Look` button.
 *
 * ### What is real here and what is standing in
 *
 * **The looks are real.** Each pairs the garment being viewed with another item
 * from our own fifteen, and the footer totals the two actual prices and the
 * actual discount. Nothing about the commerce is invented.
 *
 * **The hero shot is the product's own model image**, not a composite of both
 * garments — we cannot photograph an outfit we do not own. So the shot shows the
 * viewed item as Myntra shot it, and the panel names the companion piece. The
 * fiction is confined to the implication that one photograph shows two products;
 * no imagery is fabricated and no claim is made that is not true of the catalogue.
 */
export function StyleThisLook({ product }: { product: Product }) {
  const looks = looksFor(product);
  const [active, setActive] = useState(0);
  if (!looks.length) return null;

  const partner = looks[active];
  const total = product.price + partner.price;
  const totalMrp = product.mrp + partner.mrp;
  const off = Math.round(((totalMrp - total) / totalMrp) * 100);

  return (
    <section className="pdp-block" data-testid="style-this-look">
      <h2 className="pdp-h2">Style this Look</h2>

      <div className="look-tabs">
        {looks.map((_, index) => (
          <button
            type="button"
            key={index}
            className="look-tab"
            data-on={index === active ? "true" : undefined}
            onClick={() => setActive(index)}
          >
            Look {index + 1}
          </button>
        ))}
      </div>

      <div className="look-card">
        <div className="look-shot">
          {/* The primary shot: it is the one Myntra composed to show the whole
              garment, and the alternates are crops. */}
          <Image src={product.images[0]} alt="" width={330} height={440} sizes="330px" />

          <div className="look-panel">
            <p className="look-panel-head">
              Swipe to
              <b>Style this look</b>
            </p>

            <div className="look-thumb">
              <Image src={partner.images[0]} alt="" width={80} height={90} sizes="80px" />
              <span className="look-thumb-price">
                <s>₹{partner.mrp.toLocaleString("en-IN")}</s>
                <b>₹{partner.price.toLocaleString("en-IN")}</b>
              </span>
              {/* "HRX", not "HRX by Hrithik Roshan" — the panel is 108px wide
                  and the full listing brand overflows it. Same short form the
                  sentence uses. */}
              <span className="look-thumb-brand">{shortBrand(partner.brand)}</span>
            </div>

            <div className="look-dots" aria-hidden="true">
              {looks.map((_, index) => (
                <span key={index} data-on={index === active ? "true" : undefined} />
              ))}
            </div>

            <div className="look-thumb look-thumb-this">
              <Image src={product.images[0]} alt="" width={80} height={90} sizes="80px" />
              <span className="look-thumb-mine">This Item</span>
            </div>
          </div>

          <span className="look-ai">AI-Powered Look</span>
        </div>

        <div className="look-foot">
          <span className="look-total">
            Total Price (2 Items)
            <b>
              <s>₹{totalMrp.toLocaleString("en-IN")}</s> ₹{total.toLocaleString("en-IN")}{" "}
              <em>{off}% Off</em>
            </b>
          </span>
          <button type="button" className="look-buy">
            Buy This Look
          </button>
        </div>
      </div>
    </section>
  );
}

/**
 * Three companion pieces, deterministically. Never the same garment type as the
 * item being viewed — an outfit of two pairs of jeans is the kind of detail that
 * makes a room stop believing the rest of the screen.
 */
export function looksFor(product: Product): Product[] {
  return PRODUCTS.filter(
    (other) =>
      other.garmentType !== "non-apparel" &&
      other.garmentType !== product.garmentType &&
      other.id !== product.id,
  ).slice(0, 3);
}
