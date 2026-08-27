/**
 * Stage 3 — the difference between two garments, per axis.
 *
 * Continuous axes yield a signed percentage against the anchor, ordinal axes
 * yield signed steps, and colour is ΔE in LAB with a tone-word lookup
 * (`architectureplan.md` §7.3).
 *
 * Two rules do most of the work here:
 *
 * - **Confidence never launders itself.** Every delta carries the *minimum*
 *   confidence of the two values it was computed from. A high-confidence viewed
 *   item compared against a low-confidence anchor produces a low-confidence
 *   delta, and a low-confidence delta can never be spoken.
 * - **Cross-type comparisons carry only what transfers.** Weight and thickness
 *   move between related types; stretch, structure and surface do not. A
 *   jeans-to-t-shirt weight comparison is arithmetically valid and
 *   experientially meaningless (`context.md` §3).
 */

import { deltaE } from "@/lib/colour";
import {
  AXIS_SALIENCE,
  AXIS_THRESHOLDS,
  COLOUR_CONFIDENCE,
  COLOUR_DELTA_E_FLOOR,
  COLOUR_FAMILY_DELTA_E,
  COLOUR_NORMALISED_CAP,
  COLOUR_SALIENCE,
  CONFIDENCE_WEIGHT,
  DEFAULT_SALIENCE,
} from "@/lib/config";
import { TRANSFERABLE_AXES, TRANSFERABLE_TYPES } from "@/data/types";
import type { AxisId, Product } from "@/data/types";
import { atLeastMedium, minConfidence, usableAxes } from "./eligibility";
import type { AxisDelta, ColourDelta } from "./types";

/** Same type, or a type pair that transfers (hoodie ↔ sweatshirt). */
export function typesComparable(viewed: Product, anchor: Product): boolean {
  if (viewed.garmentType === anchor.garmentType) return true;
  return (TRANSFERABLE_TYPES[viewed.garmentType] ?? []).includes(anchor.garmentType);
}

/** Which axes may be compared between these two garments, at speakable confidence. */
export function comparableAxes(viewed: Product, anchor: Product): AxisId[] {
  const anchorUsable = new Set(usableAxes(anchor));
  const shared = usableAxes(viewed).filter((axis) => anchorUsable.has(axis));
  if (viewed.garmentType === anchor.garmentType) return shared;
  return shared.filter((axis) => TRANSFERABLE_AXES.includes(axis));
}

function salienceOf(garmentType: Product["garmentType"], axis: AxisId): number {
  return AXIS_SALIENCE[garmentType]?.[axis] ?? DEFAULT_SALIENCE;
}

/**
 * One axis. `magnitude` is signed and expressed in the axis's own scale, so a
 * reader of the debug overlay sees percent for weight, points for opacity,
 * steps for structure and a multiple for stretch — the units the thresholds in
 * `lib/config.ts` are written in.
 */
export function axisDelta(viewed: Product, anchor: Product, axis: AxisId): AxisDelta | null {
  const a = viewed.fabric.axes[axis];
  const b = anchor.fabric.axes[axis];
  if (!a || !b) return null;

  const threshold = AXIS_THRESHOLDS[axis as keyof typeof AXIS_THRESHOLDS];
  // Not every axis has a sanity ceiling — opacity is bounded 0–100 already, so
  // there is no absurd value to catch.
  const ceiling: number | undefined = "ceiling" in threshold ? threshold.ceiling : undefined;
  const confidence = minConfidence(a.confidence, b.confidence);

  let magnitude: number;
  let normalised: number;
  let clearsFloor: boolean;
  let exceedsCeiling = false;

  switch (threshold.scale) {
    case "percent": {
      const pct = b.value === 0 ? 0 : ((a.value - b.value) / b.value) * 100;
      magnitude = pct;
      normalised = Math.abs(pct) / threshold.floor;
      clearsFloor = Math.abs(pct) >= threshold.floor;
      exceedsCeiling = ceiling !== undefined && Math.abs(pct) > ceiling;
      break;
    }
    case "points":
    case "steps": {
      const diff = a.value - b.value;
      magnitude = diff;
      normalised = Math.abs(diff) / threshold.floor;
      clearsFloor = Math.abs(diff) >= threshold.floor;
      exceedsCeiling = ceiling !== undefined && Math.abs(diff) > ceiling;
      break;
    }
    case "ratio": {
      // Both tests must pass — see the note on `stretch` in lib/config.ts. A tee
      // going from 18% to 24% is a real 1.33× and only six points; neither reads
      // as a difference on its own.
      const ratio = b.value === 0 ? Infinity : a.value / b.value;
      magnitude = ratio;
      const away = ratio >= 1 ? ratio : 1 / ratio;
      normalised = away / threshold.floor;
      const pct = b.value === 0 ? Infinity : Math.abs(((a.value - b.value) / b.value) * 100);
      clearsFloor = away >= threshold.floor && pct >= 25;
      exceedsCeiling = ceiling !== undefined && away > ceiling;
      break;
    }
  }

  const direction =
    threshold.scale === "ratio"
      ? magnitude > 1
        ? "more"
        : magnitude < 1
          ? "less"
          : "same"
      : magnitude > 0
        ? "more"
        : magnitude < 0
          ? "less"
          : "same";

  const salience = salienceOf(viewed.garmentType, axis);

  return {
    axis,
    viewedValue: a.value,
    anchorValue: b.value,
    scale: threshold.scale,
    magnitude,
    direction,
    confidence,
    // A delta is only as well-sourced as its weaker half, exactly as with
    // confidence. Surfaced per evidence row in Tier 2.
    provenance: a.provenance === b.provenance ? a.provenance : "predicted",
    normalised,
    clearsFloor,
    exceedsCeiling,
    salience,
    score: normalised * salience * CONFIDENCE_WEIGHT[confidence],
  };
}

export function axisDeltas(viewed: Product, anchor: Product): AxisDelta[] {
  return comparableAxes(viewed, anchor)
    .map((axis) => axisDelta(viewed, anchor, axis))
    .filter((delta): delta is AxisDelta => delta !== null);
}

/* ------------------------------------------------------------------ *
 * Colour
 * ------------------------------------------------------------------ */

/**
 * A dominant hex misrepresents a print, and the swatch would be a lie
 * (`edgecase.md` §7).
 *
 * Derived from Myntra's own listing title rather than stored as a flag, because
 * that is what a real pipeline would have to do — the payload carries no
 * "is this patterned" field, only the words in the name.
 *
 * The line is drawn at *stripes and checks*, not at *prints*: a logo printed on
 * a solid ground still has a ground colour, and Myntra's own `colourLabel` names
 * it. A striped shirt is two colours wearing one swatch.
 */
const PATTERN = /\b(striped|stripes|checked|checks|multicolou?red?|colou?rblocked|tie[-\s]?dye|floral)\b/i;

export function isPatterned(product: Product): boolean {
  return PATTERN.test(product.name);
}

/**
 * Tone words, derived from the LAB delta rather than read off a list, so they
 * always describe *this pair* — the authored `toneWords` in `data/fabric.ts`
 * describe a colour in the abstract and would be wrong half the time as a
 * comparison.
 *
 * Note the vocabulary: **paler / darker**, never "lighter". "Lighter" is the
 * weight axis's word, and a sentence carrying both claims would use it twice
 * meaning two different things.
 */
function toneWords(viewedLab: number[], anchorLab: number[]): string[] {
  const [dL, da, db] = [
    viewedLab[0] - anchorLab[0],
    viewedLab[1] - anchorLab[1],
    viewedLab[2] - anchorLab[2],
  ];
  const words: { word: string; weight: number }[] = [];

  if (Math.abs(dL) >= 6) {
    words.push({ word: dL > 0 ? "paler" : "deeper", weight: Math.abs(dL) });
  }
  if (Math.abs(db) >= 6) {
    words.push({ word: db > 0 ? "warmer" : "cooler", weight: Math.abs(db) });
  }
  if (Math.abs(da) >= 10) {
    words.push({ word: da > 0 ? "redder" : "greener", weight: Math.abs(da) });
  }

  // Two words, never three: the phrase has to survive inside a two-claim
  // sentence that is already carrying an anchor name.
  return words
    .sort((x, y) => y.weight - x.weight)
    .slice(0, 2)
    .map((entry) => entry.word);
}

export function colourDelta(viewed: Product, anchor: Product): ColourDelta {
  const a = viewed.fabric.colour;
  const b = anchor.fabric.colour;
  const distance = deltaE(a.lab, b.lab);
  const excluded = isPatterned(viewed) || isPatterned(anchor) ? "patterned" : null;
  const mode = distance >= COLOUR_FAMILY_DELTA_E ? "family" : "tonal";
  const words = toneWords(a.lab, b.lab);

  return {
    deltaE: distance,
    clearsFloor: excluded === null && distance >= COLOUR_DELTA_E_FLOOR,
    mode,
    // A near-miss reads as a rendering artefact rather than a decision, so it is
    // hedged: 5–10 ΔE is "a touch".
    toneWords: distance < 10 && words.length ? ["a touch", ...words] : words,
    viewedLabel: viewed.colourLabel,
    anchorLabel: anchor.colourLabel,
    viewedHex: a.hex,
    anchorHex: b.hex,
    excluded,
    confidence: COLOUR_CONFIDENCE,
    provenance: "catalogue",
    score:
      excluded === null
        ? Math.min(distance / COLOUR_DELTA_E_FLOOR, COLOUR_NORMALISED_CAP) *
          COLOUR_SALIENCE *
          CONFIDENCE_WEIGHT[COLOUR_CONFIDENCE]
        : 0,
  };
}

/** Mean normalised distance across the shared axes — step 4 of `context.md` §3. */
export function similarity(viewed: Product, anchor: Product): number {
  const deltas = axisDeltas(viewed, anchor).filter((delta) => atLeastMedium(delta.confidence));
  if (!deltas.length) return Infinity;
  const total = deltas.reduce((sum, delta) => sum + delta.normalised, 0);
  return total / deltas.length;
}
