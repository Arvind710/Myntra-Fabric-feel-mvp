/**
 * The fabric axes — authored, not fetched.
 *
 * `data/catalogue.generated.ts` holds everything Myntra actually publishes about
 * these fifteen garments. Read it and notice what is missing: no weight, no
 * thickness, no opacity, no structure. On a ₹4,299 pair of Wrangler jeans the
 * catalogue does not even carry a composition string. The single tactile signal
 * anywhere in the payload is the word **"Stretchable"**, and it is a binary
 * (`reference-capture.md` §6).
 *
 * So the axes below are **predictions**, and every one of them says so:
 * `provenance: 'predicted'`, with a confidence that reflects how much the
 * catalogue actually constrains the guess. That is not a shortcut around
 * missing data — it *is* the proposal (`problemstatement.md` §12.3). A shipped
 * version would predict these from composition, construction, brand history and
 * review text; here they are authored, and Tier 2 says so out loud.
 *
 * Where a value is better constrained, confidence rises:
 * - `high`    the composition or an article attribute pins it down — 100% cotton
 *             jersey has a narrow GSM range; "Stretchable" plus 2% spandex is a
 *             real stretch signal
 * - `medium`  the garment class implies it — denim is opaque, poplin is crisp
 * - `low`     a guess from the category alone
 * - `none`    nothing in the record supports any value
 *
 * Confidence is load-bearing: the gate needs two axes at `medium` or better,
 * and no `low` axis may ever appear in a sentence (`architectureplan.md` §7.5).
 */

import type { AxisId, AxisValue, ColourProfile, ConstructionBand, Confidence, ProductId } from "./types";

/** Shorthand. Everything here is predicted unless stated otherwise. */
const p = (value: number, confidence: Confidence): AxisValue => ({
  value,
  confidence,
  provenance: "predicted",
});

/**
 * Colour, with LAB precomputed so the engine never converts at runtime.
 * Hexes are Myntra's own swatch buckets — see the note in
 * scripts/catalogue-sources.json. Tone words matter more than the swatch: no
 * meaning may be carried by colour alone (`edgecase.md` §11), so the words have
 * to work on a projector, in greyscale, for a colour-blind viewer.
 */
const COLOURS = {
  /*
   * **Three denims, not one.** Every pair of jeans in the seed catalogue used to
   * carry one identical blue, which was less accurate than Myntra's own listing
   * copy about those exact garments:
   *
   *   Roadster        "Dark shade,  light fade blue jeans"
   *   Levi's 511      "Medium shade,  heavy fade blue jeans"
   *   HRX skinny      "Blue dark wash 5-pocket mid-rise jeans"
   *   Flying Machine  "Medium shade,  light fade blue jeans"
   *   Wrangler        "Medium shade, light fade blue jeans"
   *
   * The shade words come from those listings; the *rung* each garment sits on is
   * chosen so the demo shows the case worth showing. This is mock data and it is
   * allowed to be — the question the feature answers is **"I am not sure what
   * shade this is; how does it compare to the one I already own?"**, and the
   * catalogue has to contain a pair that asks it.
   *
   * So the Roadster sits two rungs below the Levi's the shopper owns, and the
   * PDP says *two shades deeper than your Levis 511 jeans*. The HRX skinny sits
   * on the same rung as the Levi's, so a genuinely identical wash still reads
   * *almost exactly like* rather than inventing a difference.
   *
   * The step is ~11 ΔE, which keeps every denim pair
   * inside `COLOUR_DELTA_E_FLOOR`..`COLOUR_FAMILY_DELTA_E`: a difference of
   * *shade* rather than of colour. That is the only band where colour is worth
   * a sentence. Wash depth is exactly what a product photograph gets wrong, and
   * the shopper has a reference pair in the wardrobe to hold it against — which
   * is the whole premise of the feature, applied to the one axis they thought
   * they could already see. A green tee against a navy one needs no sentence;
   * the picture already told you.
   *
   * LAB is precomputed with `hexToLab` so the engine never converts at runtime.
   */
  denimDark: {
    hex: "#24405e",
    lab: [26.3, -0.38, -21.0],
    toneWords: ["deeper", "darker"],
  },
  denimMedium: {
    hex: "#33587f",
    lab: [36.39, -0.64, -25.94],
    toneWords: ["mid-depth", "cooler"],
  },
  denimFaded: {
    hex: "#4a739c",
    lab: [47.13, -2.18, -26.54],
    toneWords: ["paler", "more faded"],
  },
  /* A blue shirt is not a wash. Kept on its own value so the denim ladder
     cannot drag shirting around with it. */
  shirtBlue: {
    hex: "#0074D9",
    lab: [48.88, 11.48, -59.11],
    toneWords: ["cooler", "more indigo", "brighter"],
  },
  white: { hex: "#f2f2f2", lab: [95.49, 0, 0], toneWords: ["paler", "brighter", "cleaner"] },
  navy: { hex: "#3c4477", lab: [30.46, 11.87, -30.28], toneWords: ["deeper", "cooler", "more indigo"] },
  green: { hex: "#5eb160", lab: [65.49, -42.18, 33.71], toneWords: ["lighter", "warmer", "much greener"] },
  grey: { hex: "#808080", lab: [53.59, 0, 0], toneWords: ["flatter", "more neutral"] },
  charcoal: { hex: "#36454f", lab: [28.39, -3.25, -7.96], toneWords: ["darker", "cooler", "more slate"] },
  burgundy: { hex: "#a03245", lab: [38.18, 46.61, 14.39], toneWords: ["deeper", "warmer", "much redder"] },
  maroon: { hex: "#b03060", lab: [41.52, 54.7, 2.47], toneWords: ["deeper", "warmer"] },
} satisfies Record<string, ColourProfile>;

export interface AuthoredFabric {
  axes: Partial<Record<AxisId, AxisValue>>;
  construction: ConstructionBand;
  colour: ColourProfile;
  /** Why these numbers, in one line. Read during the L2 sweep. */
  reasoning: string;
}

/**
 * Units, per `architectureplan.md` §6.1:
 *   weight     GSM
 *   thickness  mm
 *   stretch    % recovery-adjusted elongation
 *   opacity    0–100, higher is more opaque
 *   structure  1–5 bending index, higher is stiffer
 *   surface    1–5, higher is smoother
 */
export const FABRIC: Record<ProductId, AuthoredFabric> = {
  /* ---------------- Jeans ---------------- */

  // The primary anchor. Mid-weight rigid-ish denim with a token 1% elastane —
  // the composition (70/29/1) is unusually poly-heavy for a 511, which is
  // itself part of the argument: nobody buying this knows that.
  "jeans-levis-511": {
    axes: {
      weight: p(380, "high"),
      thickness: p(1.1, "medium"),
      stretch: p(12, "high"),
      opacity: p(99, "high"),
      structure: p(4, "medium"),
      surface: p(3, "medium"),
    },
    construction: "reinforced",
    colour: COLOURS.denimFaded,
    reasoning:
      "70/29/1 cotton-poly-elastane, heavy fade, slim. 1% elastane plus 'Stretchable' reads as comfort stretch, not performance stretch.",
  },

  // The hero contrast. Lighter and roughly twice the stretch — 2% spandex
  // against the Levi's 1%, and a lighter summer-weight construction.
  "jeans-roadster-slim": {
    axes: {
      weight: p(304, "high"),
      thickness: p(0.92, "medium"),
      stretch: p(24, "high"),
      opacity: p(98, "high"),
      structure: p(3, "medium"),
      surface: p(3, "medium"),
    },
    construction: "standard",
    colour: COLOURS.denimDark,
    reasoning:
      "79/19/2 with spandex, light fade, ₹729. Double the elastane of the Levi's and a lighter hand — the contrast case.",
  },

  // Near-identical to the Levi's on every axis. VERDICT_SIMILAR is a success
  // state, not a fallback (`context.md` §3) — this product exists to prove it.
  "jeans-hrx-skinny": {
    axes: {
      weight: p(368, "high"),
      thickness: p(1.08, "medium"),
      stretch: p(13, "high"),
      opacity: p(99, "high"),
      structure: p(4, "medium"),
      surface: p(3, "medium"),
    },
    construction: "reinforced",
    colour: COLOURS.denimFaded,
    reasoning:
      "69/29.4/1.6 — within a rounding error of the Levi's on every axis. Every delta lands below its legibility floor.",
  },

  // Bought 26 months ago, beyond the memory horizon. Rigid, almost no elastane.
  "jeans-flying-machine": {
    axes: {
      weight: p(395, "high"),
      thickness: p(1.15, "medium"),
      stretch: p(9, "high"),
      opacity: p(99, "high"),
      structure: p(4, "medium"),
      surface: p(3, "medium"),
    },
    construction: "reinforced",
    colour: COLOURS.denimMedium,
    reasoning: "98.8/1.2 cotton-spandex, straight fit. Rigid, heavy, classic.",
  },

  // THE ABSTENTION PRODUCT. Myntra publishes no composition for this garment at
  // all — `Fabrics: Cotton` and nothing else. The thin data here is real, not
  // staged, which makes the demo line honest: we are not withholding a verdict
  // for effect, there is genuinely nothing to say. One axis at `medium` fails
  // the two-axis eligibility test, so the block does not render
  // (`edgecase.md` §3, row 4). Tap it in the room and say so.
  "jeans-wrangler-relaxed": {
    axes: {
      opacity: p(99, "medium"),
      weight: p(390, "low"),
      thickness: p(1.1, "low"),
      stretch: p(14, "low"),
      surface: p(3, "low"),
    },
    construction: "standard",
    colour: COLOURS.denimMedium,
    reasoning:
      "No composition published. Only the category supports any value, so nothing rises above 'low' except opacity — every pair of jeans is opaque.",
  },

  /* ---------------- T-shirts ---------------- */

  // The knit-tee anchor. 100% cotton jersey pins GSM down tightly.
  "tshirt-hrx-logo-navy": {
    axes: {
      weight: p(180, "high"),
      thickness: p(0.55, "high"),
      stretch: p(18, "medium"),
      opacity: p(88, "high"),
      structure: p(2, "medium"),
      surface: p(4, "medium"),
    },
    construction: "standard",
    colour: COLOURS.navy,
    reasoning: "Pure cotton single jersey, regular fit. A standard 180gsm tee.",
  },

  // The same garment in another colourway — deliberately byte-identical fabric.
  // Every axis delta is exactly zero, so the only thing the engine can say is
  // about colour. That is the colour-only verdict (`edgecase.md` §5).
  "tshirt-hrx-logo-green": {
    axes: {
      weight: p(180, "high"),
      thickness: p(0.55, "high"),
      stretch: p(18, "medium"),
      opacity: p(88, "high"),
      structure: p(2, "medium"),
      surface: p(4, "medium"),
    },
    construction: "standard",
    colour: COLOURS.green,
    reasoning:
      "Identical to the navy — same style, same cloth. Colour is the only axis with a non-zero delta.",
  },

  // The caution case. Lighter, thinner and visibly more sheer than the tee the
  // shopper already owns. `edgecase.md` §6.2 calls this the delicate one: it has
  // to warn without evaluating, so the sentence says "more see-through", never
  // "worse" or "flimsy".
  "tshirt-hrx-oversized": {
    axes: {
      weight: p(145, "high"),
      thickness: p(0.42, "high"),
      stretch: p(20, "medium"),
      opacity: p(72, "high"),
      structure: p(2, "medium"),
      surface: p(4, "medium"),
    },
    construction: "light",
    colour: COLOURS.white,
    reasoning:
      "Pure cotton, drop-shoulder oversized, ₹480 from ₹1299. Light jersey in white — the combination that produces a genuine sheerness surprise.",
  },

  /* ---------------- Sweatshirt and hoodie ---------------- */

  // The cross-type anchor. Only weight and thickness may transfer from here to
  // the hoodie; stretch, structure and surface may not (`context.md` §3).
  "sweatshirt-hrx-hooded": {
    axes: {
      weight: p(320, "high"),
      thickness: p(1.6, "medium"),
      stretch: p(22, "medium"),
      opacity: p(97, "high"),
      structure: p(3, "medium"),
      surface: p(3, "medium"),
    },
    construction: "standard",
    colour: COLOURS.charcoal,
    reasoning: "52/48 cotton-poly knitted hood. Mid-weight fleece-backed jersey.",
  },

  "hoodie-puma": {
    axes: {
      weight: p(400, "medium"),
      thickness: p(2.0, "medium"),
      stretch: p(16, "low"),
      opacity: p(98, "medium"),
      structure: p(3, "low"),
      surface: p(3, "low"),
    },
    construction: "standard",
    colour: COLOURS.grey,
    reasoning:
      "No composition published; `Fabrics: Cotton` only. Weight and thickness are inferable from the class, the rest is not — which is why the cross-type comparison correctly carries only those two.",
  },

  /* ---------------- Shirts ---------------- */

  // The shirting anchor. Crisp poplin, textured by the stripe weave.
  "shirt-arrow-manhattan": {
    axes: {
      weight: p(120, "high"),
      thickness: p(0.35, "medium"),
      stretch: p(3, "medium"),
      opacity: p(82, "high"),
      structure: p(4, "medium"),
      surface: p(2, "medium"),
    },
    construction: "standard",
    colour: COLOURS.shirtBlue,
    reasoning:
      "100% cotton, opaque striped poplin, slim fit. Myntra's own copy says 'Opaque', which is a rare direct tactile claim.",
  },

  // Structure and surface — the axes shirting actually turns on
  // (`architectureplan.md` §10). Heavier, stiffer and markedly more textured.
  "shirt-arrow-textured": {
    axes: {
      weight: p(140, "high"),
      thickness: p(0.44, "medium"),
      stretch: p(3, "medium"),
      opacity: p(88, "high"),
      structure: p(5, "medium"),
      surface: p(1, "medium"),
    },
    construction: "standard",
    colour: COLOURS.burgundy,
    reasoning:
      "100% cotton, textured weave. A full step stiffer and a full step rougher than the Manhattan — the shirting contrast.",
  },

  /* ---------------- Breadth ---------------- */

  "trackpants-adidas": {
    axes: {
      weight: p(210, "high"),
      thickness: p(0.7, "medium"),
      stretch: p(35, "high"),
      opacity: p(92, "medium"),
      structure: p(2, "medium"),
      surface: p(4, "medium"),
    },
    construction: "standard",
    colour: COLOURS.charcoal,
    reasoning: "100% polyester tricot. Light, smooth, high recovery.",
  },

  "kurta-libas-cotton": {
    axes: {
      weight: p(130, "medium"),
      thickness: p(0.4, "medium"),
      stretch: p(4, "medium"),
      opacity: p(78, "medium"),
      structure: p(3, "low"),
      surface: p(3, "low"),
    },
    construction: "standard",
    colour: COLOURS.white,
    reasoning:
      "Pure cotton woven, V-neck straight kurta. No composition published, so everything rests on the class.",
  },

  /* ---------------- Not a garment ---------------- */

  // A beard trimmer has no hand-feel. The empty axis map is belt-and-braces:
  // the wardrobe selector already excludes `non-apparel` structurally
  // (`edgecase.md` §4.3), and eligibility would fail this anyway.
  "trimmer-philips": {
    axes: {},
    construction: "standard",
    colour: COLOURS.maroon,
    reasoning: "Not a garment. The engine must never see it.",
  },
};
