import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { checkVerdict } from "@/lib/content-rules";
import { evaluate } from "@/lib/engine";
import { axisDelta } from "@/lib/engine/deltas";
import { formatMultiple, formatPercent } from "@/lib/engine/language";
import { runSweep } from "@/lib/sweep";
import { MEMORY_HORIZON_MONTHS } from "@/lib/config";
import { monthsBeforeEpoch } from "@/data/epoch";
import { ORDERS } from "@/data/orders";
import { getProduct, PRODUCTS } from "@/data/products";
import type {
  AxisId,
  AxisValue,
  Confidence,
  Order,
  OrderStatus,
  Product,
  ProfileId,
} from "@/data/types";

/**
 * Eval E2 — the engine, and it must be 100% (`implementationplan.md` §5).
 *
 * `lib/engine` is pure and imports no React, which is what makes this file cheap
 * to write and instant to run (`evals.md` §4). Everything below traces to a
 * numbered case in that document; where a case needs a wardrobe the seed
 * catalogue cannot express, the products are built here rather than added to
 * `data/` — the demo catalogue answers to the demo, not to the eval.
 */

const ROOT = path.resolve(__dirname, "../..");

/* ------------------------------------------------------------------ *
 * Fixtures
 * ------------------------------------------------------------------ */

const axis = (value: number, confidence: Confidence = "high"): AxisValue => ({
  value,
  confidence,
  provenance: "predicted",
});

const DENIM: Partial<Record<AxisId, AxisValue>> = {
  weight: axis(380),
  thickness: axis(1.1),
  stretch: axis(12),
  opacity: axis(99),
  structure: axis(4),
  surface: axis(3),
};

function product(overrides: Partial<Product> & Pick<Product, "id">): Product {
  return {
    styleId: 1,
    brand: "Testwear",
    name: "Testwear Men Slim Fit Jeans",
    category: "jeans",
    garmentType: "jeans",
    price: 999,
    mrp: 1999,
    discountPct: 50,
    rating: { value: 4, count: 10 },
    sizes: [{ label: "32", available: true, inventory: 5 }],
    images: ["/images/1/1.jpg"],
    colourLabel: "Blue",
    contentGroups: [],
    fabric: {
      axes: { ...DENIM },
      composition: "98% Cotton, 2% Elastane",
      construction: "standard",
      colour: { hex: "#0074D9", lab: [48.88, 11.48, -59.11], toneWords: ["cooler"] },
    },
    ...overrides,
  } as Product;
}

let orderSeq = 0;
function order(
  productId: string,
  options: {
    months?: number;
    status?: OrderStatus;
    purchasedFor?: ProfileId;
    reviewed?: boolean;
    id?: string;
    size?: string;
  } = {},
): Order {
  orderSeq += 1;
  return {
    id: options.id ?? `t-${String(orderSeq).padStart(3, "0")}`,
    productId,
    size: options.size ?? "32",
    orderedAt: monthsBeforeEpoch(options.months ?? 4),
    status: options.status ?? "delivered",
    purchasedFor: options.purchasedFor ?? "arvind",
    reviewed: options.reviewed ?? false,
    repeatPurchase: false,
  };
}

/** The seeded world, which most golden cases can be expressed against. */
const seeded = (id: string, profileId: ProfileId = "arvind", anchorOverride?: string) =>
  evaluate({ viewed: getProduct(id)!, orders: ORDERS, profileId, anchorOverride });

/* ------------------------------------------------------------------ *
 * 4.1 Anchor selection — the fourteen golden cases
 * ------------------------------------------------------------------ */

describe("E2 §4.1 · anchor selection", () => {
  it("A1 · jeans viewed, wardrobe has jeans and a tee → the jeans is chosen", () => {
    const result = seeded("jeans-roadster-slim");
    expect(result.anchor?.product.garmentType).toBe("jeans");
    expect(result.anchor?.product.id).toBe("jeans-levis-511");
  });

  it("A2 · a returned garment is never an anchor", () => {
    // No stable tactile memory of something sent back (`edgecase.md` §4.1).
    const jeans = product({ id: "j" });
    const tee = product({ id: "t", category: "tshirts", garmentType: "tshirt" });
    const result = evaluate({
      viewed: getProduct("jeans-roadster-slim")!,
      orders: [order("j", { status: "refund-credited" }), order("t")],
      profileId: "arvind",
      catalogue: [...PRODUCTS, jeans, tee],
    });
    expect(result.state).toBe("INVITE_NO_TYPE");
    expect(result.anchor).toBeNull();
  });

  it("A3 · a cancelled order is never an anchor", () => {
    const result = evaluate({
      viewed: getProduct("trackpants-adidas")!,
      orders: ORDERS,
      profileId: "arvind",
    });
    // o-007 is the cancelled pair of track pants, and it is the only pair he
    // ever ordered — so the state is an invitation, not a comparison.
    expect(result.state).toBe("INVITE_NO_TYPE");
  });

  it("A4 · an in-transit garment is not yet a referent", () => {
    // The seeded hoodie is in transit, so viewing the hoodie has to fall through
    // to the sweatshirt — A4 and A13 in one tap.
    const result = seeded("hoodie-puma");
    expect(result.anchor?.product.id).toBe("sweatshirt-hrx-hooded");
    expect(result.candidates.some((c) => c.product.id === "hoodie-puma")).toBe(false);
  });

  it("A5 · another profile's garment is invisible — DEMO-CRITICAL", () => {
    // The kurta belongs to Amma. Comparing a man's jeans to his mother's kurta
    // is the single most embarrassing output this feature could produce.
    const asArvind = seeded("kurta-libas-cotton", "arvind");
    expect(asArvind.state).toBe("INVITE_NO_TYPE");
    expect(asArvind.candidates).toHaveLength(0);

    const asAmma = seeded("kurta-libas-cotton", "amma");
    expect(asAmma.state).toBe("OWNED");
  });

  it("A6 · a wardrobe of non-apparel only is invisible to the engine", () => {
    // `evals.md` A6 says INVITE_NO_TYPE and `edgecase.md` §3 row 3 implies
    // INVITE_NO_HISTORY. The truth table is normative and the non-apparel is
    // absent from the wardrobe rather than filtered from it, so there is no
    // history at all: INVITE_NO_HISTORY. Recorded in CLAUDE.md as a decision.
    const result = evaluate({
      viewed: getProduct("jeans-roadster-slim")!,
      orders: [order("trimmer-philips", { size: "Onesize" })],
      profileId: "arvind",
    });
    expect(result.state).toBe("INVITE_NO_HISTORY");
  });

  it("A7 · equal similarity breaks by memory strength, stably across runs", () => {
    const twin = { ...DENIM };
    const older = product({ id: "twin-old", brand: "Older" });
    const newer = product({ id: "twin-new", brand: "Newer" });
    older.fabric.axes = { ...twin };
    newer.fabric.axes = { ...twin };
    const viewed = product({ id: "viewed", brand: "Viewed" });
    const orders = [
      order("twin-old", { months: 12, id: "t-a" }),
      order("twin-new", { months: 3, id: "t-b" }),
    ];
    const run = () =>
      evaluate({ viewed, orders, profileId: "arvind", catalogue: [older, newer, viewed] });

    // Identical fabric on both candidates, so similarity cannot decide it.
    expect(run().anchor?.product.id).toBe("twin-new");
    expect(run().anchor?.product.id).toBe("twin-new");

    // A true tie — same month, same flags — falls to the order id, which is
    // stable across reloads and across process restarts.
    const tied = [
      order("twin-old", { months: 3, id: "t-z" }),
      order("twin-new", { months: 3, id: "t-a" }),
    ];
    const tiedRun = () =>
      evaluate({ viewed, orders: tied, profileId: "arvind", catalogue: [older, newer, viewed] });
    expect(tiedRun().anchor?.order.id).toBe("t-a");
    expect(tiedRun().anchor?.order.id).toBe("t-a");
  });

  it("A8 · one eligible garment is used, and the switcher is suppressed", () => {
    // A picker with one option looks broken (`edgecase.md` §5).
    const result = seeded("tshirt-hrx-oversized");
    expect(result.candidates).toHaveLength(1);
    expect(result.showSwitcher).toBe(false);
  });

  it("A9 · the same SKU is OWNED, never compared to itself", () => {
    const result = seeded("jeans-levis-511");
    expect(result.state).toBe("OWNED");
    expect(result.sentence).toBe("You already own this in 32, bought in April.");
  });

  it("A10 · the same product in another size is still OWNED", () => {
    // Fabric does not vary by size.
    const result = evaluate({
      viewed: getProduct("jeans-levis-511")!,
      orders: [order("jeans-levis-511", { size: "36" })],
      profileId: "arvind",
    });
    expect(result.state).toBe("OWNED");
    expect(result.sentence).toContain("in 36");
  });

  it("A11 · the same product in another colourway reads as near-identical", () => {
    /*
     * **Amended 27 Aug**, and the amendment is the interesting part.
     *
     * A11 was written as *"colour axis only"* — the sibling colourway produces a
     * sentence about colour and nothing else. That held until colour stopped
     * being allowed to name a *hue*: "in green rather than navy blue" is the one
     * difference the photograph already shows, so it is an R4 fragment
     * (`evals.md` §5.2), and the claim was retired.
     *
     * What A11 exists to prove survives intact and is arguably better proved
     * now: a sibling colourway is **the same cloth**, it anchors to its sibling,
     * and no fabric axis clears its floor. The engine says exactly that. The
     * colour has not been lost — it renders as a swatch pair in Tier 2, where it
     * costs no claim slot.
     */
    const result = seeded("tshirt-hrx-logo-green");
    expect(result.anchor?.product.id).toBe("tshirt-hrx-logo-navy");
    expect(result.state).toBe("VERDICT_SIMILAR");
    expect(result.axesUsed).toEqual([]);
    expect(result.sentence).toBe(
      "Almost exactly like the HRX tee you bought in February.",
    );
    // Same cloth is a claim about the fabric, so it has to be true of it.
    expect(result.deltas.every((delta) => !delta.clearsFloor)).toBe(true);
    // And the colour is still there to be looked at, just not to be said.
    expect(result.colour?.clearsFloor).toBe(true);
  });

  it("A12 · a garment past the memory horizon is never default, always offered", () => {
    const result = seeded("jeans-roadster-slim");
    const stale = result.candidates.find((c) => c.product.id === "jeans-flying-machine");
    expect(stale?.beyondHorizon).toBe(true);
    expect(stale?.monthsAgo).toBeGreaterThan(MEMORY_HORIZON_MONTHS);
    expect(result.anchor?.product.id).not.toBe("jeans-flying-machine");

    // Reachable by switching, and the sentence regenerates against it.
    const switched = seeded("jeans-roadster-slim", "arvind", stale!.order.id);
    expect(switched.anchor?.product.id).toBe("jeans-flying-machine");
    expect(switched.sentence).toContain("Flying Machine");
  });

  it("A13 · hoodie against sweatshirt carries only weight and thickness", () => {
    // Weight and thickness transfer between related types; stretch, structure
    // and surface do not (`context.md` §3).
    const result = seeded("hoodie-puma");
    expect(result.deltas.map((d) => d.axis).sort()).toEqual(["thickness", "weight"]);
  });

  it("A14 · jeans viewed against a tee-only wardrobe is not eligible cross-type", () => {
    const result = evaluate({
      viewed: getProduct("jeans-roadster-slim")!,
      orders: [order("tshirt-hrx-logo-navy", { size: "M" })],
      profileId: "arvind",
    });
    expect(result.state).toBe("INVITE_NO_TYPE");
  });
});

/* ------------------------------------------------------------------ *
 * 4.2 Render state — every row of the truth table
 * ------------------------------------------------------------------ */

describe("E2 §4.2 · the invite-or-silence truth table", () => {
  const withFabric = getProduct("jeans-roadster-slim")!;
  const noFabric = getProduct("jeans-wrangler-relaxed")!; // publishes no composition
  const jeansOrder = [order("jeans-levis-511")];
  const teeOrder = [order("tshirt-hrx-logo-navy", { size: "M" })];

  it("row 1 · fabric ✅ history ✅ type ✅ → a verdict", () => {
    const result = evaluate({ viewed: withFabric, orders: jeansOrder, profileId: "arvind" });
    expect(result.state).toBe("VERDICT_CONTRAST");
  });

  it("row 2 · fabric ✅ history ✅ type ❌ → INVITE_NO_TYPE", () => {
    const result = evaluate({ viewed: withFabric, orders: teeOrder, profileId: "arvind" });
    expect(result.state).toBe("INVITE_NO_TYPE");
  });

  it("row 3 · fabric ✅ history ❌ → INVITE_NO_HISTORY", () => {
    const result = evaluate({ viewed: withFabric, orders: [], profileId: "arvind" });
    expect(result.state).toBe("INVITE_NO_HISTORY");
  });

  // The three silent rows are the ones that regress invisibly: nothing visibly
  // breaks when they start inviting instead (`evals.md` §4.2).
  it("row 4 · fabric ❌ history ✅ type ✅ → SILENT", () => {
    const result = evaluate({ viewed: noFabric, orders: jeansOrder, profileId: "arvind" });
    expect(result.state).toBe("SILENT");
    expect(result.sentence).toBeNull();
  });

  it("row 5 · fabric ❌ history ✅ type ❌ → SILENT", () => {
    const result = evaluate({ viewed: noFabric, orders: teeOrder, profileId: "arvind" });
    expect(result.state).toBe("SILENT");
    expect(result.sentence).toBeNull();
  });

  it("row 6 · fabric ❌ history ❌ → SILENT, never an invitation", () => {
    // Inviting here would be theatre: work requested that cannot help, because
    // the missing piece is Myntra's and not the shopper's (`edgecase.md` §3).
    const result = evaluate({ viewed: noFabric, orders: [], profileId: "arvind" });
    expect(result.state).toBe("SILENT");
    expect(result.sentence).toBeNull();
  });

  it("the abstention product is not special-cased — it simply lacks axes", () => {
    expect(noFabric.demoRole).toBe("abstention");
    expect(noFabric.fabric.composition).toBe("");
  });
});

/* ------------------------------------------------------------------ *
 * 4.3 Sentence generation — the content rules, over every reachable cell
 * ------------------------------------------------------------------ */

describe("E2 §4.3 · content rules", () => {
  const rows = runSweep();

  it("every reachable sentence passes every content rule", () => {
    const failures = rows
      .filter((row) => row.violations.length)
      .map((row) => `${row.product.id}: ${row.violations.map((v) => v.rule).join(", ")}`);
    expect(failures).toEqual([]);
  });

  it("never makes more than two claims", () => {
    for (const row of rows) expect(row.result.claims.length).toBeLessThanOrEqual(2);
  });

  it("never speaks an axis below medium confidence", () => {
    for (const row of rows) {
      for (const claim of row.result.claims) {
        expect(["medium", "high"]).toContain(claim.confidence);
      }
    }
  });

  it("names the anchor in every verdict, by its short name only", () => {
    for (const row of rows) {
      if (!row.result.state.startsWith("VERDICT_")) continue;
      expect(row.result.sentence).toContain(row.result.anchor!.phrase);
      expect(row.result.sentence).not.toContain(row.result.anchor!.product.name);
    }
  });

  it("reaches every state `evals.md` §5.4 requires", () => {
    const states = new Set(rows.map((row) => row.result.state));
    for (const state of [
      "VERDICT_CONTRAST",
      "VERDICT_SIMILAR",
      "VERDICT_CAUTION",
      "OWNED",
      "INVITE_NO_HISTORY",
      "INVITE_NO_TYPE",
      "SILENT",
    ]) {
      expect(states, `${state} is unreachable — the catalogue is wrong, not the eval`).toContain(
        state,
      );
    }
  });
});

/* ------------------------------------------------------------------ *
 * 4.4 Number formatting — all eight cases
 * ------------------------------------------------------------------ */

describe("E2 §4.4 · numbers", () => {
  it("rounds percentages to the nearest 5", () => {
    expect(formatPercent(-20.8)).toBe("20%");
    expect(formatPercent(17.4)).toBe("15%");
  });

  it("renders whole multiples as words and awkward ones as numerals", () => {
    expect(formatMultiple(2.1)).toBe("twice");
    expect(formatMultiple(3.0)).toBe("three times");
    expect(formatMultiple(2.6)).toBe("2.5 times");
  });

  it("says 'twice the stretch', never '2% more elastane'", () => {
    // The stretch axis is elongation, not fibre content. A composition figure in
    // a sentence would be a specification claim (`edgecase.md` §6.3, E4).
    const result = seeded("jeans-roadster-slim");
    expect(result.sentence).toContain("twice the stretch");
    expect(result.sentence).not.toMatch(/elastane|spandex|%\s*(cotton|poly)/i);
  });

  it("drops an axis whose delta is exactly zero, silently", () => {
    const same = product({ id: "same" });
    const delta = axisDelta(same, product({ id: "other" }), "weight")!;
    expect(delta.magnitude).toBe(0);
    expect(delta.clearsFloor).toBe(false);
  });

  it("drops an axis below its legibility floor", () => {
    const lighter = product({ id: "lighter" });
    lighter.fabric.axes = { ...DENIM, weight: axis(370) }; // 2.6% — real, unfeelable
    const delta = axisDelta(lighter, product({ id: "base" }), "weight")!;
    expect(delta.clearsFloor).toBe(false);
  });

  it("drops an axis above its sanity ceiling, and logs it", () => {
    // "300% heavier" is a bad record, not a finding (`edgecase.md` §6.3).
    const absurd = product({ id: "absurd" });
    absurd.fabric.axes = { ...DENIM, weight: axis(1900) };
    const anchor = product({ id: "anchor" });
    const result = evaluate({
      viewed: absurd,
      orders: [order("anchor")],
      profileId: "arvind",
      catalogue: [absurd, anchor],
    });
    expect(result.deltas.find((d) => d.axis === "weight")?.exceedsCeiling).toBe(true);
    expect(result.axesUsed).not.toContain("weight");
    expect(result.trace.warnings.join(" ")).toContain("sanity ceiling");
  });
});

/* ------------------------------------------------------------------ *
 * 4.5 Determinism — the demo is a performance
 * ------------------------------------------------------------------ */

describe("E2 §4.5 · determinism", () => {
  function walk(dir: string): string[] {
    const out: string[] = [];
    for (const entry of readdirSync(dir)) {
      const full = path.join(dir, entry);
      if (statSync(full).isDirectory()) out.push(...walk(full));
      else if (/\.tsx?$/.test(entry)) out.push(full);
    }
    return out;
  }
  const engineFiles = walk(path.join(ROOT, "lib/engine"));
  const stripComments = (src: string) =>
    src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

  it("produces byte-identical output across 100 runs", () => {
    const once = () =>
      JSON.stringify(
        PRODUCTS.map((viewed) => evaluate({ viewed, orders: ORDERS, profileId: "arvind" })),
      );
    const first = once();
    for (let i = 0; i < 99; i += 1) expect(once()).toBe(first);
  });

  it("has no Math.random or Date.now anywhere in lib/engine", () => {
    // Asserted by static check, not by hope (`evals.md` §4.5).
    const offenders = engineFiles.filter((file) =>
      /\bMath\s*\.\s*random\s*\(|\bDate\s*\.\s*now\s*\(/.test(
        stripComments(readFileSync(file, "utf8")),
      ),
    );
    expect(offenders.map((f) => path.relative(ROOT, f))).toEqual([]);
  });

  it("imports no React — that is what makes this whole file cheap", () => {
    const offenders = engineFiles.filter((file) =>
      /from\s+["']react["']|require\(["']react["']\)/.test(readFileSync(file, "utf8")),
    );
    expect(offenders.map((f) => path.relative(ROOT, f))).toEqual([]);
  });

  it("dates the wardrobe from the fixed epoch, so the words do not drift", () => {
    // Opened cold in three months, the anchor is still "bought in April" and the
    // Flying Machine is still outside the memory horizon (`edgecase.md` §9).
    expect(monthsBeforeEpoch(4)).toBe("2026-04-27T00:00:00.000Z");
    expect(seeded("jeans-roadster-slim").sentence).toContain("you've bought twice");
    expect(seeded("shirt-arrow-textured").sentence).toContain("December 2025");
  });
});

/* ------------------------------------------------------------------ *
 * The bug most likely to ship (`edgecase.md` §5)
 * ------------------------------------------------------------------ */

describe("E2 · switching the anchor regenerates the sentence", () => {
  it("never renders the old sentence against a new anchor name", () => {
    const base = seeded("jeans-roadster-slim");
    const other = base.candidates.find((c) => c.order.id !== base.anchor!.order.id)!;
    const switched = seeded("jeans-roadster-slim", "arvind", other.order.id);

    expect(switched.anchor!.order.id).toBe(other.order.id);
    expect(switched.sentence).not.toBe(base.sentence);
    expect(switched.sentence).toContain(switched.anchor!.phrase);
    // A stale sentence with a fresh anchor is a lie, and it is the most likely
    // bug in this feature — so assert the numbers moved too, not just the name.
    expect(checkVerdict(switched, getProduct("jeans-roadster-slim")!)).toEqual([]);
  });
});
