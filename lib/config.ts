/**
 * Constants the engine reads. Deliberately outside `lib/engine` so the engine
 * stays a pure function of its inputs and these stay reviewable in one place.
 */

/**
 * How long a garment stays a vivid enough referent to anchor a comparison.
 *
 * **Decided at P1: 18 months** — the value `edgecase.md` §13 proposed, now
 * confirmed against the seeded history rather than left open. It has to sit
 * between two real orders to mean anything, and it does:
 *
 * - the Levi's 511, bought 14 and 4 months ago → inside, and the default anchor
 * - the Flying Machine jeans, bought 26 months ago → outside
 *
 * Beyond the horizon a garment is excluded from *default* anchor selection but
 * is still offered in the switcher, marked with its date (`edgecase.md` §4.4).
 * The shopper knows what they remember better than a constant does.
 */
export const MEMORY_HORIZON_MONTHS = 18;

/**
 * How many of the strongest-remembered candidates the similarity step ranks
 * over (`architectureplan.md` §7.2). Small on purpose: memory strength should
 * decide the shortlist, similarity should decide the pick.
 */
export const MEMORY_POOL = 5;

/**
 * Legibility floors and sanity ceilings per axis (`evals.md` §5.3).
 *
 * Below the floor an axis is dropped from the sentence — the difference is real
 * but nobody would feel it. Above the ceiling it is dropped *and logged*, on the
 * grounds that a 400% weight delta is a data error, not a garment.
 *
 * These are the starting values the sweep in P2 will move. They live here now
 * because P1's coverage script has to know them to prove that each verdict shape
 * is reachable from the seed data at all.
 *
 * Units follow `architectureplan.md` §6.1. `percent` axes compare as a signed
 * percentage of the anchor; `points` compares as an absolute difference on a
 * 0–100 scale; `steps` compares as ordinal steps; `ratio` is a multiple.
 */
export type AxisScale = "percent" | "points" | "steps" | "ratio";

export interface AxisThreshold {
  scale: AxisScale;
  floor: number;
  ceiling?: number;
}

export const AXIS_THRESHOLDS = {
  weight: { scale: "percent", floor: 8, ceiling: 200 },
  thickness: { scale: "percent", floor: 10, ceiling: 200 },
  // Stretch is the one axis with two ways to clear the floor: a 1.5× ratio or a
  // 25% change. A tee going from 18% to 24% stretch is a real 1.33× but only six
  // points — neither reads as a difference, so both tests have to pass.
  stretch: { scale: "ratio", floor: 1.5, ceiling: 5 },
  opacity: { scale: "points", floor: 10 },
  structure: { scale: "steps", floor: 1, ceiling: 3 },
  surface: { scale: "steps", floor: 1, ceiling: 3 },
} as const satisfies Record<string, AxisThreshold>;

/**
 * ΔE below this is not a colour difference a shopper would name. 2–3 is around
 * the just-noticeable threshold; 5 is where a difference reads as deliberate
 * rather than as a rendering artefact (`evals.md` §5.3).
 */
export const COLOUR_DELTA_E_FLOOR = 5;

/**
 * The caution shape fires when a difference crosses a category-specific concern
 * threshold rather than merely clearing the legibility floor. Sheerness on a
 * knit is the canonical one: a tee dropping 15 opacity points is the difference
 * between "fine" and "I can see my skin through it".
 */
export const CAUTION_THRESHOLDS = {
  opacityDropPoints: 15,
  thicknessDropPercent: 20,
} as const;
