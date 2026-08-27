/**
 * The data model. `architectureplan.md` §6.
 *
 * Everything the engine reasons over is declared here. Nothing in this file or
 * anywhere else under data/ may call `Date.now()` or `Math.random()` — seeded
 * dates derive from a fixed epoch so the artefact opens identically in three
 * months (`edgecase.md` §9). Eval E1 asserts that statically.
 */

/* ------------------------------------------------------------------ *
 * 6.1 Fabric attributes — the vocabulary the whole engine speaks
 * ------------------------------------------------------------------ */

/** Six axes, each with a unit, a direction and a natural-language pair. */
export type AxisId =
  | "weight" //     GSM              heavier    ↔ lighter
  | "thickness" //  mm               thicker    ↔ thinner
  | "stretch" //    % recovery-adj   stretchier ↔ more rigid
  | "opacity" //    0–100            more opaque ↔ more sheer
  | "structure" //  bending index    stiffer    ↔ softer / more fluid
  | "surface"; //   ordinal          textured   ↔ smooth

export const AXIS_IDS: AxisId[] = [
  "weight",
  "thickness",
  "stretch",
  "opacity",
  "structure",
  "surface",
];

export type Confidence = "high" | "medium" | "low" | "none";

/**
 * Where a value came from. Surfaced in Tier 2, because a prediction presented as
 * a measurement is the one dishonesty this feature cannot afford
 * (`problemstatement.md` §11.5).
 *
 * `predicted` is the dominant value and that is the point: the live catalogue
 * holds fibre percentages and the word "Stretchable", and nothing else
 * (`reference-capture.md` §6).
 */
export type Provenance = "catalogue" | "predicted" | "review-inferred";

export interface AxisValue {
  /** Normalised to the axis unit. */
  value: number;
  confidence: Confidence;
  provenance: Provenance;
}

/**
 * Construction, without lab data. Myntra holds no SPI numbers, so this is a
 * band, expressed only relationally and only at high confidence
 * (`architectureplan.md` §6.2). Never a number, never a badge.
 */
export type ConstructionBand = "standard" | "reinforced" | "light";

export interface ColourProfile {
  hex: string;
  /** Perceptual comparison happens in LAB, not RGB. Precomputed — the engine
   *  never converts at runtime (`implementationplan.md` §4). */
  lab: [number, number, number];
  /** "cooler", "deeper", "more indigo". The swatch is never shown alone
   *  (`edgecase.md` §11) — these words carry the meaning without it. */
  toneWords: string[];
}

export interface FabricProfile {
  axes: Partial<Record<AxisId, AxisValue>>;
  /** Myntra's own string, verbatim: "98% cotton, 2% elastane". */
  composition: string;
  construction: ConstructionBand;
  colour: ColourProfile;
}

/* ------------------------------------------------------------------ *
 * 6.4 Product and wardrobe
 * ------------------------------------------------------------------ */

export type ProductId = string;
export type OrderId = string;
export type ProfileId = string;
export type Size = string;

/**
 * Listing category. Only apparel is eligible as an anchor — footwear, beauty and
 * accessories are absent from the wardrobe selector entirely, not filtered at
 * the last step (`edgecase.md` §4.3).
 */
export type CategoryId =
  | "jeans"
  | "tshirts"
  | "shirts"
  | "sweatshirts"
  | "track-pants"
  | "kurtas"
  | "personal-care";

/**
 * The hard filter for anchor selection. Jeans compare to jeans. Weight and
 * thickness may cross between related types; stretch, structure and
 * construction may not (`context.md` §3).
 */
export type GarmentType =
  | "jeans"
  | "tshirt"
  | "shirt"
  | "sweatshirt"
  | "hoodie"
  | "trackpants"
  | "kurta"
  /** Not a garment. Present so the trimmer in the real order history has a
   *  type, and so the wardrobe selector can exclude it by construction. */
  | "non-apparel";

/** Which garment types may share an anchor, and on which axes only. */
export const TRANSFERABLE_TYPES: Partial<Record<GarmentType, GarmentType[]>> = {
  hoodie: ["sweatshirt"],
  sweatshirt: ["hoodie"],
};

/** Weight and thickness survive a cross-type comparison. Nothing else does. */
export const TRANSFERABLE_AXES: AxisId[] = ["weight", "thickness"];

export const APPAREL_TYPES: GarmentType[] = [
  "jeans",
  "tshirt",
  "shirt",
  "sweatshirt",
  "hoodie",
  "trackpants",
  "kurta",
];

/**
 * What each product exists to prove in the demo (`architectureplan.md` §10).
 * Carried in the data rather than a comment so the coverage script can check it.
 */
export type DemoRole = "hero" | "abstention" | "colour-critical";

export interface SizeOption {
  label: Size;
  available: boolean;
  /** Drives the orange `1 left` chip on the PDP (`reference-capture.md` §22). */
  inventory: number;
}

export interface Product {
  id: ProductId;
  brand: string;
  name: string;
  category: CategoryId;
  garmentType: GarmentType;
  price: number;
  mrp: number;
  discountPct: number;
  rating: { value: number; count: number };
  sizes: SizeOption[];
  images: string[];
  fabric: FabricProfile;
  demoRole?: DemoRole;
  /**
   * Extension beyond `architectureplan.md` §6.4, required by two rules that
   * cannot be implemented without it: the PDP's colour-variant strip
   * (`reference-capture.md` §21) and the anchor case "same product, different
   * colourway → colour axis only" (`edgecase.md` §5). Products sharing a
   * `colourwayOf` are the same garment in different colours.
   */
  colourwayOf?: string;
  colourLabel: string;
  /** Myntra's own accordion copy, verbatim (`reference-capture.md` §5). */
  contentGroups: { title: string; bullets: string[] }[];
  styleId: number;
}

/**
 * Verbatim from the live app (`reference-capture.md` §17). The status vocabulary
 * is Myntra's, not ours, and the eligibility rule is a subset of it — which is
 * the point: `context.md` §3's exclusion needs no new data.
 */
export type OrderStatus =
  | "delivered" //             ✅ anchor eligible — held it
  | "delivered-replacement" // ✅ anchor eligible — held it
  | "cancelled" //             ❌ never arrived
  | "refund-credited" //       ❌ a return: no stable tactile memory
  | "in-transit"; //           ❌ not yet held

export const ELIGIBLE_STATUSES: ReadonlySet<OrderStatus> = new Set<OrderStatus>([
  "delivered",
  "delivered-replacement",
]);

/** The literal labels the app renders (`reference-capture.md` §17). */
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  delivered: "Delivered",
  "delivered-replacement": "Delivered (Replacement)",
  cancelled: "Cancelled",
  "refund-credited": "Refund Credited",
  "in-transit": "In Transit",
};

export interface Order {
  id: OrderId;
  productId: ProductId;
  size: Size;
  /** ISO. Derived from EPOCH in data/epoch.ts — never from `Date.now()`. */
  orderedAt: string;
  status: OrderStatus;
  /** Myntra's "Who is this purchased for?" (`reference-capture.md` §18).
   *  The filter on this field is mandatory and DEMO-CRITICAL. */
  purchasedFor: ProfileId;
  /** The lavender review strip is a real per-order state, and one of the four
   *  memory-strength signals (`reference-capture.md` §17). */
  reviewed: boolean;
  repeatPurchase: boolean;
}

export interface Profile {
  id: ProfileId;
  name: string;
  /** Whether this is the shopper whose account it is. */
  isPrimary: boolean;
}

/* ------------------------------------------------------------------ *
 * The generated half — what Myntra actually holds
 * ------------------------------------------------------------------ */

/**
 * One row of data/catalogue.generated.ts. Written by
 * scripts/fetch-catalogue.mjs; never edited by hand.
 */
export interface CatalogueRecord {
  id: ProductId;
  styleId: number;
  brand: string;
  name: string;
  price: number;
  mrp: number;
  discountPct: number;
  rating: number;
  ratingCount: number;
  colourLabel: string;
  colourHex: string | null;
  sizes: SizeOption[];
  colourways: { styleId: number; label: string; hex: string | null }[];
  contentGroups: { title: string; bullets: string[] }[];
  /** The only fibre information Myntra publishes, and it is not a hand. */
  composition: string | null;
  /** Everything Myntra holds as structured attributes. The evidence exhibit. */
  articleAttributes: Record<string, string>;
  images: string[];
  sourcePath: string;
}
