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

/* ------------------------------------------------------------------ *
 * P2 — the knobs the engine turns
 * ------------------------------------------------------------------ */

import type { AxisId, Confidence, GarmentType } from "@/data/types";

/**
 * `confidenceWeight` in the ranking score (`architectureplan.md` §7.4).
 *
 * `low` and `none` are zero rather than small on purpose: no axis below
 * `medium` may appear in a sentence (`edgecase.md` §6.1), so an axis that
 * cannot be spoken must not be able to win the ranking either.
 */
export const CONFIDENCE_WEIGHT: Record<Confidence, number> = {
  high: 1,
  medium: 0.7,
  low: 0,
  none: 0,
};

/**
 * Axis salience per garment type — **decided at P2**, the open item
 * `architectureplan.md` §20 and `implementationplan.md` §12 both defer to here.
 *
 * `architectureplan.md` §7.4 states the shape of the answer: *"weight and
 * stretch dominate for denim; opacity and structure for knitwear; structure and
 * surface for shirting. It encodes what a shopper in that category actually
 * wonders about."* These numbers are that sentence, made arithmetic.
 *
 * The scale is not arbitrary. A delta is normalised as a multiple of its own
 * legibility floor, so a 20% weight change on denim scores 2.5 before salience,
 * while a one-step change on an ordinal axis scores exactly 1.0 — ordinals
 * cannot run away the way percentages can. Salience above 1 therefore reads as
 * *"this axis is what the category is about, and a single step of it outranks a
 * large percentage change elsewhere"*, which is precisely the shirting case:
 * a full step stiffer is the thing about a textured weave, not the 15% of extra
 * weight that comes with it.
 *
 * Tuned against the L2 sweep, which is the method `evals.md` §5.3 prescribes.
 */
export const AXIS_SALIENCE: Record<GarmentType, Partial<Record<AxisId, number>>> = {
  // Denim: how heavy it hangs and how much it gives. Nobody wonders whether
  // jeans are opaque.
  jeans: { weight: 1.0, stretch: 1.0, thickness: 0.6, structure: 0.5, surface: 0.4, opacity: 0.2 },
  // Knitwear: sheerness first — it is the one tactile surprise a tee can hold.
  tshirt: { opacity: 1.0, weight: 0.9, thickness: 0.8, structure: 0.6, surface: 0.5, stretch: 0.5 },
  sweatshirt: { weight: 1.0, thickness: 0.9, structure: 0.5, surface: 0.5, stretch: 0.4, opacity: 0.3 },
  hoodie: { weight: 1.0, thickness: 0.9, structure: 0.5, surface: 0.5, stretch: 0.4, opacity: 0.3 },
  // Shirting turns on hand, not on mass: crisp or fluid, smooth or textured.
  shirt: { structure: 2.2, surface: 2.0, opacity: 0.8, weight: 0.6, thickness: 0.5, stretch: 0.3 },
  trackpants: { stretch: 1.2, weight: 0.8, surface: 0.6, thickness: 0.5, structure: 0.4, opacity: 0.4 },
  kurta: { opacity: 1.2, structure: 1.0, weight: 0.8, thickness: 0.6, surface: 0.5, stretch: 0.3 },
  // Never reached: non-apparel is absent from the wardrobe by construction
  // (`edgecase.md` §4.3) and fails eligibility besides.
  "non-apparel": {},
};

/** Used when a garment type carries no entry for an axis. */
export const DEFAULT_SALIENCE = 0.5;

/**
 * Memory strength (`context.md` §3 step 3): recency · kept · repeat · reviewed.
 *
 * *Kept* is not scored because it is not a variable — the wardrobe selector only
 * ever contains kept garments (`architectureplan.md` §6.4). Recency dominates,
 * and a repeat purchase is worth roughly six months of it: buying the same
 * garment twice is the strongest statement a shopper makes about remembering it.
 */
export const MEMORY_WEIGHTS = {
  recency: 50,
  repeat: 30,
  reviewed: 10,
} as const;

/**
 * Colour is the one axis where Myntra's payload is not thin: every record
 * carries a colour label and a swatch hex (`data/types.ts`, `CatalogueRecord`).
 * So a colour delta is `catalogue` provenance at `high` confidence, unlike the
 * six predicted fabric axes.
 */
export const COLOUR_CONFIDENCE: Confidence = "high";

/**
 * Colour's weight in the ranking, and the point past which a bigger ΔE stops
 * buying more attention.
 *
 * Both exist because colour is the one axis the shopper can already see. A photo
 * lies about *tone* — "a touch deeper and cooler than the pair you own" is
 * information — but nobody needs to be told that a green tee is not a navy one.
 * So the useful range is narrow: ΔE is capped at twice its floor before scoring,
 * and salience sits below the fabric axes the photo cannot show. Without the cap
 * a 26-point ΔE outranked a 25% weight difference, and the sentence spent one of
 * its two claims saying "in grey rather than black".
 */
export const COLOUR_SALIENCE = 0.6;
export const COLOUR_NORMALISED_CAP = 2;

/**
 * Above this ΔE the two colours are not the same colour in different tones,
 * they are different colours — and the sentence should name them rather than
 * describe a shift ("in green rather than navy blue", not "much paler").
 */
export const COLOUR_FAMILY_DELTA_E = 25;

/**
 * Tier 2's bars — how far from centre a delta of `n × its legibility floor`
 * draws (`architectureplan.md` §8.2).
 *
 * **This constant is what stops the chart normalising itself.** The prohibition
 * in `context.md` §2.1 is against a 0–100 scale fitted to whatever happens to be
 * on screen, because that makes a trivial difference look enormous whenever
 * nothing larger is beside it. So the mapping is fixed and global: four times
 * the floor fills the half-track, on every garment, in every comparison. The
 * same difference always draws the same bar, and a bar that reaches the end is
 * genuinely at the top of the range rather than merely the biggest one here.
 */
export const BAR_FULL_SCALE = 4;

/**
 * How much ΔE counts as one *shade*.
 *
 * "In green rather than navy blue" tells a shopper looking at a photograph
 * nothing they did not already know. **"Two shades deeper than the pair you
 * own" does** — wash depth is the thing product photography most reliably gets
 * wrong, and the shopper has a reference garment in the wardrobe to hold it
 * against. Quantising the difference into shades is what turns a colour from
 * something you can see into something you can compare.
 *
 * 10 is one rung of the denim ladder in `data/fabric.ts`, which is itself read
 * off Myntra's own dark/medium/light listing copy. So "one shade" means the step
 * between two washes Myntra describes differently — not a number we invented and
 * then wrote garments to fit.
 */
export const SHADE_STEP_DELTA_E = 10;
