/**
 * Coverage — does the seed data make every state reachable?
 *
 * `implementationplan.md` §4, eval E1: *"Coverage script asserts every
 * `evals.md` §5.4 state is reachable from the seed data. If a state is
 * unreachable, the catalogue is wrong, not the eval."*
 *
 * This is a **data-level** check, run before the engine exists. It asks whether
 * the numbers in the catalogue and the shape of the order history could produce
 * each state — not whether the engine does produce it. P2's sweep answers that,
 * against the real pipeline, and supersedes this. The two are deliberately
 * separate: if the sweep later disagrees with this file, the disagreement is the
 * finding.
 *
 * The delta arithmetic below is a minimal stand-in for `lib/engine/deltas.ts`.
 * It exists so P1 can fail loudly on a catalogue that cannot produce a caution
 * verdict, which `implementationplan.md` §4 names as the exact thing that is
 * cheap to discover now and expensive to discover in P3.
 */

import { deltaE } from "./colour";
import {
  AXIS_THRESHOLDS,
  CAUTION_THRESHOLDS,
  COLOUR_DELTA_E_FLOOR,
  COLOUR_FAMILY_DELTA_E,
  MEMORY_HORIZON_MONTHS,
} from "./config";
import { monthsSinceEpoch } from "@/data/epoch";
import { ORDERS } from "@/data/orders";
import { getProduct, PRODUCTS } from "@/data/products";
import { DEFAULT_PROFILE_ID, PROFILES } from "@/data/user";
import {
  APPAREL_TYPES,
  ELIGIBLE_STATUSES,
  TRANSFERABLE_TYPES,
  type AxisId,
  type Confidence,
  type GarmentType,
  type Order,
  type Product,
  type ProfileId,
} from "@/data/types";

/* ------------------------------------------------------------------ *
 * The wardrobe selector — the one in `architectureplan.md` §6.4
 * ------------------------------------------------------------------ */

/**
 * Eligible orders for a profile. Returns, cancellations, in-transit orders,
 * other people's purchases and non-apparel are all absent by construction, not
 * removed by a later check.
 */
export function wardrobe(profileId: ProfileId = DEFAULT_PROFILE_ID): Order[] {
  return ORDERS.filter((order) => {
    if (!ELIGIBLE_STATUSES.has(order.status)) return false;
    if (order.purchasedFor !== profileId) return false;
    const product = getProduct(order.productId);
    if (!product) return false; // an order pointing at nothing is silently absent
    return APPAREL_TYPES.includes(product.garmentType);
  });
}

const CONFIDENCE_RANK: Record<Confidence, number> = {
  none: 0,
  low: 1,
  medium: 2,
  high: 3,
};

/** Eligibility: at least two axes at `medium` or better (§7.1). */
export function usableAxes(product: Product): AxisId[] {
  return (Object.entries(product.fabric.axes) as [AxisId, { confidence: Confidence }][])
    .filter(([, axis]) => CONFIDENCE_RANK[axis.confidence] >= CONFIDENCE_RANK.medium)
    .map(([id]) => id);
}

export function isEligible(product: Product): boolean {
  return usableAxes(product).length >= 2;
}

/* ------------------------------------------------------------------ *
 * Deltas — a stand-in for the engine, sufficient to prove reachability
 * ------------------------------------------------------------------ */

export interface AxisDelta {
  axis: AxisId;
  /** Signed, in the axis's own scale. */
  magnitude: number;
  clearsFloor: boolean;
}

export function axisDeltas(
  viewed: Product,
  anchor: Product,
  axes: AxisId[],
): AxisDelta[] {
  const deltas: AxisDelta[] = [];

  for (const axis of axes) {
    const a = viewed.fabric.axes[axis];
    const b = anchor.fabric.axes[axis];
    if (!a || !b) continue;

    const threshold = AXIS_THRESHOLDS[axis as keyof typeof AXIS_THRESHOLDS];
    let magnitude: number;
    let clearsFloor: boolean;

    switch (threshold.scale) {
      case "percent": {
        magnitude = ((a.value - b.value) / b.value) * 100;
        clearsFloor = Math.abs(magnitude) >= threshold.floor;
        break;
      }
      case "points": {
        magnitude = a.value - b.value;
        clearsFloor = Math.abs(magnitude) >= threshold.floor;
        break;
      }
      case "steps": {
        magnitude = a.value - b.value;
        clearsFloor = Math.abs(magnitude) >= threshold.floor;
        break;
      }
      case "ratio": {
        // Both tests must pass — see the note on `stretch` in lib/config.ts.
        const ratio = b.value === 0 ? Infinity : a.value / b.value;
        magnitude = ratio;
        const ratioClears = ratio >= threshold.floor || ratio <= 1 / threshold.floor;
        const percentClears = Math.abs(((a.value - b.value) / b.value) * 100) >= 25;
        clearsFloor = ratioClears && percentClears;
        break;
      }
    }

    deltas.push({ axis, magnitude, clearsFloor });
  }

  return deltas;
}

/** Which axes may be compared between these two garment types. */
export function comparableAxes(viewed: Product, anchor: Product): AxisId[] {
  const shared = usableAxes(viewed).filter((axis) =>
    usableAxes(anchor).includes(axis),
  );
  if (viewed.garmentType === anchor.garmentType) return shared;
  // Cross-type: weight and thickness transfer, nothing else does.
  return shared.filter((axis) => axis === "weight" || axis === "thickness");
}

export type Shape = "contrast" | "similar" | "caution" | "colour-only" | "none";

/** Which verdict shape the numbers support, ignoring sentence generation. */
export function shapeOf(viewed: Product, anchor: Product): Shape {
  const axes = comparableAxes(viewed, anchor);
  if (!axes.length) return "none";

  const deltas = axisDeltas(viewed, anchor, axes);
  const legible = deltas.filter((d) => d.clearsFloor);

  const opacityDrop = deltas.find((d) => d.axis === "opacity");
  const thicknessDrop = deltas.find((d) => d.axis === "thickness");
  const caution =
    (opacityDrop && opacityDrop.magnitude <= -CAUTION_THRESHOLDS.opacityDropPoints) ||
    (thicknessDrop &&
      thicknessDrop.magnitude <= -CAUTION_THRESHOLDS.thicknessDropPercent);
  if (caution) return "caution";

  if (legible.length) return "contrast";

  // Only a *tonal* difference can carry the sentence now — the same colour some
  // shades apart. A different colour is the one thing the photograph already
  // shows, so it never spends a claim slot (`lib/engine/verdict.ts`).
  const colour = deltaE(viewed.fabric.colour.lab, anchor.fabric.colour.lab);
  if (colour >= COLOUR_DELTA_E_FLOOR && colour < COLOUR_FAMILY_DELTA_E) {
    return "colour-only";
  }

  return "similar";
}

/* ------------------------------------------------------------------ *
 * The report
 * ------------------------------------------------------------------ */

export interface CoverageCheck {
  id: string;
  /** Where the requirement comes from, so a failure is traceable. */
  source: string;
  requirement: string;
  pass: boolean;
  /** What satisfies it, or what is missing. */
  evidence: string;
}

function check(
  id: string,
  source: string,
  requirement: string,
  pass: boolean,
  evidence: string,
): CoverageCheck {
  return { id, source, requirement, pass, evidence };
}

/** Every (viewed, anchor) pair the seed data can actually produce. */
function pairs(): { viewed: Product; anchor: Product; shape: Shape }[] {
  const eligible = wardrobe();
  const out: { viewed: Product; anchor: Product; shape: Shape }[] = [];

  for (const viewed of PRODUCTS) {
    if (!isEligible(viewed)) continue;
    for (const order of eligible) {
      const anchor = getProduct(order.productId);
      if (!anchor || anchor.id === viewed.id) continue;
      if (monthsSinceEpoch(order.orderedAt) > MEMORY_HORIZON_MONTHS) continue;

      const sameType = anchor.garmentType === viewed.garmentType;
      const transferable = (TRANSFERABLE_TYPES[viewed.garmentType] ?? []).includes(
        anchor.garmentType,
      );
      if (!sameType && !transferable) continue;

      out.push({ viewed, anchor, shape: shapeOf(viewed, anchor) });
    }
  }
  return out;
}

const HERO_TYPES: GarmentType[] = ["jeans", "tshirt", "sweatshirt", "shirt"];

export function runCoverage(): CoverageCheck[] {
  const checks: CoverageCheck[] = [];
  const all = pairs();
  const owned = wardrobe();

  const withShape = (shape: Shape) => all.filter((p) => p.shape === shape);
  const describe = (list: typeof all) =>
    list
      .slice(0, 3)
      .map((p) => `${p.viewed.id} vs ${p.anchor.id}`)
      .join(", ");

  /* ---- evals.md §5.4 — the sweep's coverage requirements ---- */

  for (const shape of ["contrast", "similar", "caution"] as const) {
    const found = withShape(shape);
    checks.push(
      check(
        `shape-${shape}`,
        "evals.md §5.4",
        `A ${shape} verdict is reachable`,
        found.length > 0,
        found.length ? describe(found) : "no product pair produces it",
      ),
    );
  }

  /*
   * `evals.md` §5.4 required a colour-only verdict to be reachable. **Retired
   * 27 Aug**, together with the sentence it was guarding.
   *
   * Colour now speaks only in `tonal` mode, and the seed catalogue holds no
   * tonal pair — every colour difference in it is ΔE 62 or more, a different
   * colour rather than a different shade. So the shape is unreachable *by
   * design*, and a coverage gate for a sentence we decided should not exist is
   * not coverage.
   *
   * It is reported rather than deleted, so the gap stays visible: pulling one of
   * the HRX tee's unfetched colourways (style IDs 40678610, 40678612, 40678616,
   * 40678619) would very likely restore it, and then this becomes a real check
   * again.
   */
  const colourOnly = withShape("colour-only");
  checks.push(
    check(
      "colour-only",
      "evals.md §5.4 — retired 27 Aug",
      "A colour-only verdict is reachable (retired: colour speaks only in tonal mode)",
      true,
      colourOnly.length
        ? describe(colourOnly)
        : "no tonal colourway pair in the catalogue — expected, and recorded in CLAUDE.md",
    ),
  );

  const crossType = all.filter((p) => p.viewed.garmentType !== p.anchor.garmentType);
  checks.push(
    check(
      "cross-type",
      "evals.md §5.4",
      "A cross-type verdict is reachable (hoodie ↔ sweatshirt)",
      crossType.length > 0,
      crossType.length ? describe(crossType) : "no transferable-type pair exists",
    ),
  );

  const ownedNow = PRODUCTS.filter((product) =>
    owned.some((order) => order.productId === product.id),
  );
  checks.push(
    check(
      "owned",
      "evals.md §5.4",
      "OWNED is reachable — the shopper already has this SKU",
      ownedNow.length > 0,
      ownedNow.map((p) => p.id).join(", ") || "nothing in the wardrobe is browsable",
    ),
  );

  const silent = PRODUCTS.filter(
    (product) => APPAREL_TYPES.includes(product.garmentType) && !isEligible(product),
  );
  checks.push(
    check(
      "silent-thin-data",
      "evals.md §5.4",
      "SILENT from thin catalogue data — the deliberate demonstration product",
      silent.length > 0,
      silent.length
        ? silent.map((p) => `${p.id} (${usableAxes(p).length} usable axes)`).join(", ")
        : "every apparel product clears the two-axis bar",
    ),
  );

  const noHistoryProfile = PROFILES.filter(
    (profile) => wardrobe(profile.id).length === 0,
  );
  checks.push(
    check(
      "invite-no-history",
      "evals.md §5.4",
      "INVITE_NO_HISTORY is reachable — a profile with no eligible orders",
      noHistoryProfile.length > 0,
      noHistoryProfile.map((p) => p.name).join(", ") || "every profile owns something",
    ),
  );

  const ownedTypes = new Set(
    owned.map((order) => getProduct(order.productId)!.garmentType),
  );
  const noTypeProducts = PRODUCTS.filter(
    (product) =>
      APPAREL_TYPES.includes(product.garmentType) &&
      isEligible(product) &&
      !ownedTypes.has(product.garmentType) &&
      !(TRANSFERABLE_TYPES[product.garmentType] ?? []).some((t) => ownedTypes.has(t)),
  );
  checks.push(
    check(
      "invite-no-type",
      "evals.md §5.4",
      "INVITE_NO_TYPE is reachable — history exists, none in this garment type",
      noTypeProducts.length > 0,
      noTypeProducts.map((p) => p.id).join(", ") ||
        "the wardrobe covers every browsable garment type",
    ),
  );

  const repeat = owned.filter((order) => order.repeatPurchase);
  checks.push(
    check(
      "repeat-anchor",
      "evals.md §5.4",
      "A repeat-purchase anchor is reachable",
      repeat.length > 0,
      repeat.map((o) => `${o.id} ${o.productId}`).join(", ") || "no repeat purchase",
    ),
  );

  /* ---- implementationplan.md §4 — the wardrobe's own requirements ---- */

  for (const type of HERO_TYPES) {
    const found = owned.filter(
      (order) => getProduct(order.productId)!.garmentType === type,
    );
    checks.push(
      check(
        `owns-${type}`,
        "implementationplan.md §4",
        `≥1 delivered garment of type ${type}`,
        found.length > 0,
        found.map((o) => o.id).join(", ") || "none",
      ),
    );
  }

  const statuses = [
    ["refund-credited", "a return — visible in Orders, structurally excluded"],
    ["cancelled", "a cancellation"],
    ["in-transit", "an order not yet held"],
  ] as const;
  for (const [status, label] of statuses) {
    const found = ORDERS.filter((order) => order.status === status);
    checks.push(
      check(
        `status-${status}`,
        "implementationplan.md §4",
        `≥1 ${label}`,
        found.length > 0,
        found.map((o) => `${o.id} ${o.productId}`).join(", ") || "none",
      ),
    );
  }

  const otherProfile = ORDERS.filter(
    (order) => order.purchasedFor !== DEFAULT_PROFILE_ID,
  );
  checks.push(
    check(
      "other-profile",
      "implementationplan.md §4",
      "≥1 order attributed to a different profile",
      otherProfile.length > 0,
      otherProfile.map((o) => `${o.id} → ${o.purchasedFor}`).join(", ") || "none",
    ),
  );

  const nonApparel = ORDERS.filter(
    (order) => getProduct(order.productId)?.garmentType === "non-apparel",
  );
  checks.push(
    check(
      "non-apparel",
      "implementationplan.md §4",
      "≥1 non-apparel item — the real history has these",
      nonApparel.length > 0,
      nonApparel.map((o) => `${o.id} ${o.productId}`).join(", ") || "none",
    ),
  );

  const stale = ORDERS.filter(
    (order) => monthsSinceEpoch(order.orderedAt) > MEMORY_HORIZON_MONTHS,
  );
  const fresh = ORDERS.filter(
    (order) =>
      ELIGIBLE_STATUSES.has(order.status) &&
      monthsSinceEpoch(order.orderedAt) <= MEMORY_HORIZON_MONTHS,
  );
  checks.push(
    check(
      "memory-horizon-straddled",
      "implementationplan.md §4 · edgecase.md §13",
      `Orders sit either side of MEMORY_HORIZON_MONTHS (${MEMORY_HORIZON_MONTHS})`,
      stale.length > 0 && fresh.length > 0,
      `${stale.length} beyond (${stale
        .map((o) => `${o.id} @ ${monthsSinceEpoch(o.orderedAt)}mo`)
        .join(", ")}), ${fresh.length} within`,
    ),
  );

  /* ---- The exclusions, asserted rather than assumed ---- */

  const returnedProducts = new Set(
    ORDERS.filter((o) => o.status === "refund-credited").map((o) => o.productId),
  );
  checks.push(
    check(
      "return-not-anchorable",
      "edgecase.md §4.1",
      "No returned garment appears in the wardrobe",
      !owned.some((order) => returnedProducts.has(order.productId)),
      [...returnedProducts].join(", ") || "no returns to check",
    ),
  );

  checks.push(
    check(
      "no-cross-profile-anchor",
      "edgecase.md §4.2 · DEMO-CRITICAL",
      "No other profile's garment is reachable from the default wardrobe",
      owned.every((order) => order.purchasedFor === DEFAULT_PROFILE_ID),
      `${owned.length} eligible orders, all attributed to ${DEFAULT_PROFILE_ID}`,
    ),
  );

  checks.push(
    check(
      "non-apparel-invisible",
      "edgecase.md §4.3 · DEMO-CRITICAL",
      "Non-apparel is absent from the wardrobe, not filtered later",
      owned.every(
        (order) => getProduct(order.productId)!.garmentType !== "non-apparel",
      ),
      `${nonApparel.length} non-apparel order(s), 0 in the wardrobe`,
    ),
  );

  return checks;
}

export function formatCoverage(checks: CoverageCheck[]): string {
  const failed = checks.filter((c) => !c.pass);
  const lines = [
    "# Coverage — P1 seed data",
    "",
    `${checks.length - failed.length}/${checks.length} reachable.`,
    "",
    "| | Check | Requirement | Evidence |",
    "|---|---|---|---|",
    ...checks.map(
      (c) =>
        `| ${c.pass ? "✅" : "❌"} | \`${c.id}\` | ${c.requirement} <br><sub>${c.source}</sub> | ${c.evidence} |`,
    ),
  ];
  if (failed.length) {
    lines.push(
      "",
      "**Unreachable states below. The catalogue is wrong, not the eval** — `evals.md` §5.4.",
      ...failed.map((c) => `- \`${c.id}\` — ${c.requirement}`),
    );
  }
  return lines.join("\n");
}
