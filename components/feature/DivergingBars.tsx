"use client";

import type { BarRow } from "@/lib/tier2";
import { colourSentence } from "@/lib/tier2";
import type { ColourDelta } from "@/lib/engine/types";

/**
 * The one thing Feels Like adds inside Myntra's frame (`architectureplan.md` §8.2).
 *
 * Four rules, and every one of them is a rejection of something that tested
 * badly or that lies (`context.md` §2.1):
 *
 * 1. **Zero is the garment you already own**, named. Not a category average, not
 *    a neutral midpoint — the reference point is a thing in the shopper's
 *    wardrobe, which is the whole argument of the feature.
 * 2. **Never normalised.** The bar length comes from a fixed global scale
 *    (`BAR_FULL_SCALE`), so the same difference draws the same bar on every
 *    garment. A chart rescaled to whatever is on screen makes a trivial
 *    difference look enormous whenever nothing bigger is beside it.
 * 3. **Never a radar.** Six spokes imply six commensurable quantities and a
 *    total area that means something. None of that is true.
 * 4. **Three rows at most.** Past that it stops being a sentence with a picture
 *    and becomes a spec sheet, which is the construction this feature exists to
 *    avoid.
 *
 * The colour pair is a swatch, not a bar — ΔE has no direction a shopper would
 * recognise — and it is **never shown without its tone words** (`edgecase.md`
 * §11), because a projector and a colour-blind viewer see the words and not the
 * swatch.
 */
export function DivergingBars({
  rows,
  anchorName,
  colour,
}: {
  rows: BarRow[];
  anchorName: string;
  colour: ColourDelta | null;
}) {
  if (!rows.length && !colour) return null;

  return (
    <div className="bars" data-testid="diverging-bars">
      <p className="bars-zero">
        Zero is your <b>{anchorName}</b>
      </p>

      {rows.map((row) => (
        <div className="bar-row" key={row.axis} data-axis={row.axis}>
          <div className="bar-head">
            <span className="bar-axis">{row.label}</span>
            <span className="bar-claim">{row.comparative}</span>
          </div>
          <div className="bar-line">
            <span className="bar-pole">{row.poles.less}</span>
            <span className="bar-track">
              <span className="bar-zero-rule" />
              <span
                className="bar-fill"
                data-towards={row.towards}
                data-clamped={row.clamped ? "true" : undefined}
                style={{ width: `${row.fraction * 50}%` }}
              />
            </span>
            <span className="bar-pole">{row.poles.more}</span>
          </div>
        </div>
      ))}

      {colour ? (
        <div className="bar-row bar-row-colour" data-axis="colour">
          <div className="bar-head">
            <span className="bar-axis">Colour</span>
            <span className="bar-claim">{colourSentence(colour)}</span>
          </div>
          <div className="swatch-pair">
            <span className="swatch">
              <span className="swatch-chip" style={{ background: colour.anchorHex }} />
              <span className="swatch-label">yours · {colour.anchorLabel}</span>
            </span>
            <span className="swatch">
              <span className="swatch-chip" style={{ background: colour.viewedHex }} />
              <span className="swatch-label">this one · {colour.viewedLabel}</span>
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
