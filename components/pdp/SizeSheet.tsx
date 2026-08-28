"use client";

import { DELIVERY_DAY } from "@/lib/dates";
import { SHIPPING_ADDRESS } from "@/data/user";
import type { Product } from "@/data/types";
import { ChevronRight } from "./icons";

/**
 * The size sheet — **Myntra's, captured** (`reference-capture.md` §26).
 *
 * It replaces the one micro-state this project used to invent. `CLAUDE.md`'s P4
 * decision was that Myntra opens a sheet here and that *"inventing that sheet
 * would be inventing a screen"*, so the artefact printed a line pointing at the
 * chips instead. Eight frames arrived on 28 August and the sheet is no longer
 * invented, so the line is retired and this is what both buttons open.
 *
 * **One component, two callers**, which is what the captures show: the Add to
 * Bag frames and the Buy Now frames are the same sheet with a different pink
 * CTA — `DONE` and `Buy Now`. Everything above the button is identical.
 *
 * Three things in the capture are **not** built, because each needs data this
 * catalogue does not hold (`edgecase.md` §11a):
 *
 * - the `Show sizing used by <brand>` checkbox, which switches the chips
 *   between the numeric scale and the brand's own — a second scale per brand
 * - the measurement line (`BODY: To Fit Waist 34.0in`), which is size-chart data
 * - a *different* price per chip. The price under each chip here is the
 *   garment's own, which is true: it does not vary by size in this catalogue
 *
 * The first two would be invented body and fit data on the one screen a
 * fabric-feel pitch cannot afford to be caught inventing on.
 */
export function SizeSheet({
  product,
  size,
  cta,
  onSize,
  onConfirm,
  onClose,
}: {
  product: Product;
  size: string | null;
  /** `DONE` from Add to Bag, `Buy Now` from Buy Now — the only difference. */
  cta: "DONE" | "Buy Now";
  onSize: (size: string) => void;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <div className="sheet-layer" data-testid="size-picker">
      <div className="sheet-scrim" onClick={onClose} role="presentation" />
      <section
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Select size"
      >
        <div className="sheet-body">
          <div className="picker-head">
            <h2 className="picker-title">
              {size ? `Size: ${size}` : "Select Size"}
            </h2>
            {/* A mark. There is no size chart behind it and inventing one is
                inventing measurements (`architectureplan.md` §5). */}
            <span className="picker-chart" data-inert="true">
              Size Chart <ChevronRight size={15} />
            </span>
          </div>

          <div className="picker-chips">
            {product.sizes.map((option) => (
              <div className="picker-slot" key={option.label}>
                <button
                  type="button"
                  className="size-chip picker-chip"
                  data-state={
                    !option.available ? "off" : option.label === size ? "on" : "free"
                  }
                  disabled={!option.available}
                  /* The chip's text is the label *and* the price, so without
                     this its accessible name is "32 ₹729" and nothing can ask
                     for size 32 by name. */
                  aria-label={option.label}
                  aria-pressed={option.label === size}
                  onClick={() => onSize(option.label)}
                >
                  <span className="picker-chip-label">{option.label}</span>
                  <span className="picker-chip-price">
                    ₹{product.price.toLocaleString("en-IN")}
                  </span>
                </button>
                <span className="size-note">
                  {option.available && option.inventory === 1 ? "1 left" : ""}
                </span>
              </div>
            ))}
          </div>

          {/*
            The summary row appears only once a size is chosen — in the frames
            without a selection it is not there. Seller and price are the
            catalogue's; the delivery date is the same one the PDP promises as
            *"Get it by Tomorrow"*, computed once in `lib/dates.ts`.
          */}
          {size && (
            <div className="picker-summary" data-testid="picker-summary">
              <span className="picker-summary-left">
                <span>
                  Seller: <b>{product.brand.toUpperCase()}</b>
                </span>
                <span>
                  Delivery by {DELIVERY_DAY} - {SHIPPING_ADDRESS.pincode}
                </span>
              </span>
              <span className="picker-summary-right">
                <s>MRP ₹{product.mrp.toLocaleString("en-IN")}</s>
                <span>
                  <b>₹{product.price.toLocaleString("en-IN")}</b>{" "}
                  <em>({product.discountPct}% OFF)</em>
                </span>
              </span>
            </div>
          )}
        </div>

        <div className="sheet-foot">
          <button
            type="button"
            className="sheet-dismiss picker-cta"
            onClick={onConfirm}
            disabled={!size}
            data-testid="picker-cta"
          >
            {cta}
          </button>
        </div>
      </section>
    </div>
  );
}
