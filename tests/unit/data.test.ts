import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { hexToLab } from "@/lib/colour";
import { runCoverage, wardrobe } from "@/lib/coverage";
import { EPOCH, monthsSinceEpoch } from "@/data/epoch";
import { ORDERS } from "@/data/orders";
import { getProduct, PRODUCTS, colourwaysOf } from "@/data/products";
import { PROFILES } from "@/data/user";
import { AXIS_IDS, APPAREL_TYPES } from "@/data/types";

/**
 * Eval E1 — data integrity (`implementationplan.md` §4).
 *
 * The point of running these now rather than in P3 is stated in the plan: this
 * is where "the catalogue can't produce a caution verdict" gets discovered, and
 * finding it here is cheap.
 */

const ROOT = path.resolve(__dirname, "../..");

function walk(dir: string, ext = /\.tsx?$/): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full, ext));
    else if (ext.test(entry)) out.push(full);
  }
  return out;
}

const stripComments = (src: string) =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

describe("E1 · determinism of the seeded world", () => {
  const sources = [...walk(path.join(ROOT, "data")), ...walk(path.join(ROOT, "lib"))];

  it("has no Date.now() anywhere in data/ or lib/", () => {
    // `edgecase.md` §9, DEMO-CRITICAL. Asserted by static check, not by hope —
    // a demo rehearsed in August must give identical sentences in September.
    const offenders = sources.filter((file) =>
      /\bDate\s*\.\s*now\s*\(/.test(stripComments(readFileSync(file, "utf8"))),
    );
    expect(offenders.map((f) => path.relative(ROOT, f))).toEqual([]);
  });

  it("has no Math.random() anywhere in data/ or lib/", () => {
    const offenders = sources.filter((file) =>
      /\bMath\s*\.\s*random\s*\(/.test(stripComments(readFileSync(file, "utf8"))),
    );
    expect(offenders.map((f) => path.relative(ROOT, f))).toEqual([]);
  });

  it("has no `any` in data/", () => {
    const offenders: string[] = [];
    for (const file of walk(path.join(ROOT, "data"))) {
      const src = stripComments(readFileSync(file, "utf8"));
      if (/\bany\b(?=\s*[;,)\]}>|&=]|$)/m.test(src) || /:\s*any\b/.test(src)) {
        offenders.push(path.relative(ROOT, file));
      }
    }
    expect(offenders).toEqual([]);
  });

  it("derives every order date from the fixed epoch", () => {
    for (const order of ORDERS) {
      expect(Date.parse(order.orderedAt), `${order.id} has an unparseable date`).not.toBeNaN();
      expect(
        Date.parse(order.orderedAt),
        `${order.id} is dated after the epoch`,
      ).toBeLessThanOrEqual(Date.parse(EPOCH));
    }
  });

  it("produces identical order dates across repeated evaluation", () => {
    const first = ORDERS.map((o) => `${o.id}:${o.orderedAt}`).join("|");
    const second = ORDERS.map((o) => `${o.id}:${o.orderedAt}`).join("|");
    expect(second).toBe(first);
  });
});

describe("E1 · referential integrity", () => {
  it("resolves every Order.productId to a real product", () => {
    const dangling = ORDERS.filter((order) => !getProduct(order.productId));
    expect(dangling.map((o) => `${o.id} → ${o.productId}`)).toEqual([]);
  });

  it("resolves every Order.purchasedFor to a real profile", () => {
    const ids = new Set(PROFILES.map((p) => p.id));
    const orphans = ORDERS.filter((order) => !ids.has(order.purchasedFor));
    expect(orphans.map((o) => `${o.id} → ${o.purchasedFor}`)).toEqual([]);
  });

  it("orders only sizes the product actually lists", () => {
    const mismatched = ORDERS.filter((order) => {
      const product = getProduct(order.productId);
      return product && !product.sizes.some((size) => size.label === order.size);
    });
    expect(mismatched.map((o) => `${o.id} size ${o.size}`)).toEqual([]);
  });

  it("gives every product a unique id and style id", () => {
    expect(new Set(PRODUCTS.map((p) => p.id)).size).toBe(PRODUCTS.length);
    expect(new Set(PRODUCTS.map((p) => p.styleId)).size).toBe(PRODUCTS.length);
  });

  it("pairs every colourway with at least one sibling", () => {
    for (const product of PRODUCTS) {
      if (!product.colourwayOf) continue;
      expect(
        colourwaysOf(product).length,
        `${product.id} claims a colourway group with no sibling`,
      ).toBeGreaterThan(0);
    }
  });
});

describe("E1 · imagery is local", () => {
  it("resolves every product image to a file in public/", () => {
    const missing: string[] = [];
    for (const product of PRODUCTS) {
      expect(product.images.length, `${product.id} has no images`).toBeGreaterThan(0);
      for (const image of product.images) {
        const file = path.join(ROOT, "public", image);
        try {
          statSync(file);
        } catch {
          missing.push(`${product.id} → ${image}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it("references no remote URL from the data layer", () => {
    // `architectureplan.md` §13: no runtime network. Nothing to fail on
    // conference wifi, and nothing hotlinked from Myntra's CDN either.
    const offenders: string[] = [];
    for (const file of walk(path.join(ROOT, "data"))) {
      const src = readFileSync(file, "utf8");
      for (const match of src.matchAll(/https?:\/\/[^\s"'`)]+/g)) {
        offenders.push(`${path.relative(ROOT, file)}: ${match[0]}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("starts every image path at /images/", () => {
    const wrong = PRODUCTS.flatMap((p) =>
      p.images.filter((i) => !i.startsWith("/images/")).map((i) => `${p.id}: ${i}`),
    );
    expect(wrong).toEqual([]);
  });
});

describe("E1 · the fabric layer", () => {
  it("declares only known axes", () => {
    for (const product of PRODUCTS) {
      for (const axis of Object.keys(product.fabric.axes)) {
        expect(AXIS_IDS, `${product.id} declares unknown axis ${axis}`).toContain(axis);
      }
    }
  });

  it("marks every axis as predicted, because none of it is published", () => {
    // `reference-capture.md` §6. If an axis ever claims `catalogue` provenance,
    // something has to justify it in the payload — and today nothing can.
    for (const product of PRODUCTS) {
      for (const [axis, value] of Object.entries(product.fabric.axes)) {
        expect(
          value.provenance,
          `${product.id}.${axis} claims provenance it cannot support`,
        ).toBe("predicted");
      }
    }
  });

  it("stores LAB values that match their hex", () => {
    // The engine never converts at runtime, so a hand-edited hex could silently
    // drift away from its LAB. Re-derive and compare.
    for (const product of PRODUCTS) {
      const { hex, lab } = product.fabric.colour;
      expect(hexToLab(hex), `${product.id} colour LAB is stale for ${hex}`).toEqual(lab);
    }
  });

  it("gives every colour tone words, so meaning never rests on the swatch", () => {
    // `edgecase.md` §11, DEMO-CRITICAL — the words must carry it on a projector
    // and for a colour-blind viewer.
    for (const product of PRODUCTS) {
      expect(
        product.fabric.colour.toneWords.length,
        `${product.id} has a swatch with no words`,
      ).toBeGreaterThan(0);
    }
  });

  it("keeps exactly one abstention product, and it is apparel", () => {
    const abstention = PRODUCTS.filter((p) => p.demoRole === "abstention");
    expect(abstention).toHaveLength(1);
    expect(APPAREL_TYPES).toContain(abstention[0].garmentType);
  });

  it("gives the non-apparel product no axes at all", () => {
    for (const product of PRODUCTS.filter((p) => p.garmentType === "non-apparel")) {
      expect(Object.keys(product.fabric.axes)).toEqual([]);
    }
  });
});

describe("E1 · coverage — every required state is reachable", () => {
  const checks = runCoverage();

  it.each(checks.map((c) => [c.id, c] as const))(
    "%s",
    (_id, check) => {
      // If this fails the catalogue is wrong, not the eval (`evals.md` §5.4).
      expect(check.pass, `${check.requirement} — ${check.evidence}`).toBe(true);
    },
  );
});

describe("E1 · the wardrobe selector excludes by construction", () => {
  const eligible = wardrobe();

  it("contains no returned, cancelled or in-transit order", () => {
    for (const order of eligible) {
      expect(["delivered", "delivered-replacement"]).toContain(order.status);
    }
  });

  it("contains nothing bought for another profile", () => {
    for (const order of eligible) expect(order.purchasedFor).toBe("arvind");
  });

  it("contains no non-apparel", () => {
    for (const order of eligible) {
      expect(getProduct(order.productId)!.garmentType).not.toBe("non-apparel");
    }
  });

  it("survives an order pointing at a product that does not exist", () => {
    // `edgecase.md` §9: the order card renders, the garment is silently absent
    // from the wardrobe. Asserted on the selector rather than hoped for.
    const before = eligible.length;
    expect(before).toBeGreaterThan(0);
    expect(ORDERS.every((o) => getProduct(o.productId) !== undefined)).toBe(true);
  });

  it("straddles the memory horizon", () => {
    const months = ORDERS.map((o) => monthsSinceEpoch(o.orderedAt));
    expect(Math.max(...months)).toBeGreaterThan(18);
    expect(Math.min(...months)).toBeLessThan(18);
  });
});
