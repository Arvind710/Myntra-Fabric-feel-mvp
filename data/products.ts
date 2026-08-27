/**
 * The catalogue: Myntra's own record joined to the authored fabric axes.
 *
 * Two halves, deliberately kept apart:
 *  - `data/catalogue.generated.ts` — what Myntra publishes. Fetched, frozen,
 *    never hand-edited.
 *  - `data/fabric.ts` — what the feature predicts. Authored, and honest about it.
 *
 * The seam between them is the whole pitch. Everything above this line is
 * infrastructure Myntra already has; everything below it is the proposal.
 */

import { CATALOGUE_RECORDS } from "./catalogue.generated";
import { FABRIC } from "./fabric";
import type {
  CategoryId,
  DemoRole,
  GarmentType,
  Product,
  ProductId,
  Size,
} from "./types";

interface Assignment {
  category: CategoryId;
  garmentType: GarmentType;
  demoRole?: DemoRole;
  /** Products sharing this key are the same garment in different colours. */
  colourwayOf?: string;
  /** Sizes to render as sold out, and one to render as `1 left` in orange. */
  soldOut?: Size[];
  lastOne?: Size;
}

/**
 * What each product is for. `scripts/catalogue-sources.json` records why each
 * style ID was picked; this records how it behaves.
 */
const ASSIGNMENTS: Record<ProductId, Assignment> = {
  "jeans-roadster-slim": {
    category: "jeans",
    garmentType: "jeans",
    demoRole: "hero",
    soldOut: ["28"],
    lastOne: "34",
  },
  "jeans-levis-511": { category: "jeans", garmentType: "jeans", demoRole: "hero" },
  "jeans-hrx-skinny": { category: "jeans", garmentType: "jeans", soldOut: ["38"] },
  "jeans-flying-machine": { category: "jeans", garmentType: "jeans" },
  "jeans-wrangler-relaxed": {
    category: "jeans",
    garmentType: "jeans",
    demoRole: "abstention",
  },
  "tshirt-hrx-oversized": {
    category: "tshirts",
    garmentType: "tshirt",
    demoRole: "hero",
    lastOne: "M",
  },
  "tshirt-hrx-logo-navy": {
    category: "tshirts",
    garmentType: "tshirt",
    colourwayOf: "hrx-brand-logo-tee",
  },
  "tshirt-hrx-logo-green": {
    category: "tshirts",
    garmentType: "tshirt",
    demoRole: "colour-critical",
    colourwayOf: "hrx-brand-logo-tee",
    soldOut: ["XXL"],
  },
  "hoodie-puma": { category: "sweatshirts", garmentType: "hoodie", demoRole: "hero" },
  "sweatshirt-hrx-hooded": { category: "sweatshirts", garmentType: "sweatshirt" },
  "shirt-arrow-manhattan": { category: "shirts", garmentType: "shirt" },
  "shirt-arrow-textured": {
    category: "shirts",
    garmentType: "shirt",
    demoRole: "hero",
    soldOut: ["46"],
  },
  "trackpants-adidas": { category: "track-pants", garmentType: "trackpants" },
  "kurta-libas-cotton": { category: "kurtas", garmentType: "kurta" },
  "trimmer-philips": { category: "personal-care", garmentType: "non-apparel" },
};

function assemble(id: ProductId): Product {
  const record = CATALOGUE_RECORDS[id];
  const fabric = FABRIC[id];
  const assignment = ASSIGNMENTS[id];

  // Build-time, not runtime: a missing half is a TypeScript-adjacent error that
  // should stop the build rather than render a broken card in the room.
  if (!record) throw new Error(`No catalogue record for ${id}`);
  if (!fabric) throw new Error(`No fabric profile for ${id}`);
  if (!assignment) throw new Error(`No assignment for ${id}`);

  return {
    id,
    styleId: record.styleId,
    brand: record.brand,
    name: record.name,
    category: assignment.category,
    garmentType: assignment.garmentType,
    price: record.price,
    mrp: record.mrp,
    discountPct: record.discountPct,
    rating: { value: record.rating, count: record.ratingCount },
    sizes: record.sizes.map((size) => ({
      label: size.label,
      available: size.available && !assignment.soldOut?.includes(size.label),
      // Stock counts are not in Myntra's payload. `1 left` is a demo state,
      // authored here rather than invented inside a component.
      inventory: size.label === assignment.lastOne ? 1 : size.available ? 25 : 0,
    })),
    images: record.images,
    colourLabel: record.colourLabel,
    contentGroups: record.contentGroups,
    fabric: {
      axes: fabric.axes,
      composition: record.composition ?? "",
      construction: fabric.construction,
      colour: fabric.colour,
    },
    demoRole: assignment.demoRole,
    colourwayOf: assignment.colourwayOf,
  };
}

export const PRODUCTS: Product[] = Object.keys(ASSIGNMENTS).map(assemble);

const BY_ID = new Map(PRODUCTS.map((product) => [product.id, product]));

export function getProduct(id: ProductId): Product | undefined {
  return BY_ID.get(id);
}

/**
 * Other colourways of the same garment, for the PDP's variant strip and for the
 * "same product, different colourway" anchor case (`edgecase.md` §5).
 */
export function colourwaysOf(product: Product): Product[] {
  if (!product.colourwayOf) return [];
  return PRODUCTS.filter(
    (other) => other.colourwayOf === product.colourwayOf && other.id !== product.id,
  );
}

/**
 * The browsable catalogue — **apparel only**.
 *
 * The beard trimmer is a real Myntra purchase and it belongs in the order
 * history, where it does a job: it proves that non-apparel is absent from the
 * wardrobe selector *by construction* rather than filtered out at the last step
 * (`edgecase.md` §4.3, coverage row `non-apparel-invisible`). What it does not
 * need is a product page. Myntra sells trimmers, but this artefact is an
 * argument about cloth, and a beard trimmer with `Select Size · Onesize` and a
 * size recommendation card above it is a screen that makes the room ask the
 * wrong question.
 *
 * So the rule is one line rather than a special case for one SKU: **you can buy
 * apparel here, and the history remembers everything.** Four components were
 * each writing this condition out; they now share it.
 */
export const SHOPPABLE: Product[] = PRODUCTS.filter(
  (product) => product.garmentType !== "non-apparel",
);

export function isShoppable(product: Product): boolean {
  return product.garmentType !== "non-apparel";
}

export function productsInCategory(category: CategoryId): Product[] {
  return PRODUCTS.filter((product) => product.category === category);
}
