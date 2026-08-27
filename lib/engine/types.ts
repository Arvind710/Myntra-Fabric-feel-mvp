/**
 * The engine's vocabulary.
 *
 * `lib/engine` is pure, deterministic and imports no React — that constraint is
 * what makes the whole eval layer cheap (`implementationplan.md` §5), so nothing
 * in this directory may reach for a component, a hook, `Date.now()` or
 * `Math.random()`. Eval E2 asserts all four statically.
 */

import type { AxisScale } from "@/lib/config";
import type {
  AxisId,
  Confidence,
  Order,
  Product,
  ProfileId,
  Provenance,
} from "@/data/types";

/**
 * The complete set (`edgecase.md` §2). The engine resolves to exactly one of
 * these; there are no others, and `SILENT` is a first-class outcome rather than
 * an error path (`architectureplan.md` P4).
 */
export type RenderState =
  | "VERDICT_CONTRAST"
  | "VERDICT_SIMILAR"
  | "VERDICT_CAUTION"
  | "OWNED"
  | "INVITE_NO_HISTORY"
  | "INVITE_NO_TYPE"
  | "SILENT";

/** Colour is not one of the six axes but it can carry a claim (`edgecase.md` §7). */
export type ClaimSource = AxisId | "colour";

export interface AxisDelta {
  axis: AxisId;
  viewedValue: number;
  anchorValue: number;
  scale: AxisScale;
  /** Signed, in the axis's own scale — percent, points, steps, or a ratio. */
  magnitude: number;
  direction: "more" | "less" | "same";
  /** The **minimum** of the pair. Confidence never launders itself (§7.3). */
  confidence: Confidence;
  provenance: Provenance;
  /** |magnitude| as a multiple of the axis's legibility floor. 1 = exactly at it. */
  normalised: number;
  clearsFloor: boolean;
  /** Suspect data. Dropped and logged rather than spoken (`edgecase.md` §6.3). */
  exceedsCeiling: boolean;
  salience: number;
  /** |normalised| × salience × confidenceWeight (`architectureplan.md` §7.4). */
  score: number;
}

export interface ColourDelta {
  deltaE: number;
  clearsFloor: boolean;
  /** `family` — different colours; `tonal` — the same colour, shifted. */
  mode: "family" | "tonal";
  toneWords: string[];
  viewedLabel: string;
  anchorLabel: string;
  viewedHex: string;
  anchorHex: string;
  /** Set when a print or stripe makes a dominant hex a lie (`edgecase.md` §7). */
  excluded: "patterned" | null;
  confidence: Confidence;
  provenance: Provenance;
  score: number;
}

/**
 * One thing the sentence says. Two of these, at most, ever (`architectureplan.md`
 * P5) — the cap is enforced in `verdict.ts` and asserted by eval E2.
 */
export interface Claim {
  source: ClaimSource;
  /** Attaches to "… than your Levi's": `20% lighter`, `stiffer`. */
  comparative: string;
  /** The unnumbered form the caution shape uses: `thinner`. */
  qualitative: string;
  /** Noun phrase for a ", with …" tail: `twice the stretch`. */
  noun?: string;
  /** How this claim joins the sentence when it is the second one. */
  join: "and" | "with" | "bare";
  score: number;
  confidence: Confidence;
  provenance: Provenance;
  /** One line for the Tier 2 evidence row (`architectureplan.md` §8.2). */
  evidence: string;
}

/** A garment from the wardrobe that could anchor the comparison. */
export interface AnchorCandidate {
  /** The most recent order of this garment — the switcher shows one row per
   *  garment, not one per purchase. */
  order: Order;
  product: Product;
  /** >1 makes this a repeat purchase: the strongest memory signal there is. */
  timesBought: number;
  monthsAgo: number;
  /** Past MEMORY_HORIZON_MONTHS: never the default, always in the switcher. */
  beyondHorizon: boolean;
  reviewed: boolean;
  memoryScore: number;
  /** Mean normalised axis distance from the viewed garment. Lower is closer.
   *  `null` until the similarity step scores it. */
  similarity: number | null;
  /** "the Levis 511 jeans you bought in April" — the shopper's own words. */
  phrase: string;
  /** Switcher row: "Levis 511 jeans · April 2026". */
  label: string;
}

export interface GateCondition {
  name: string;
  pass: boolean;
  detail: string;
}

/** Everything `?debug=1` renders (`architectureplan.md` §14). */
export interface Trace {
  usableAxes: AxisId[];
  eligible: boolean;
  wardrobeSize: number;
  candidateCount: number;
  anchorReason: string;
  gate: GateCondition[];
  /** Ceiling drops and other suspect-data notes. Collected, never printed —
   *  the engine has no side effects (`edgecase.md` §6.3). */
  warnings: string[];
}

export interface EngineInput {
  viewed: Product;
  /** Seeded history plus anything bought in-session (`architectureplan.md` §9). */
  orders: Order[];
  profileId: ProfileId;
  /** The shopper's manual pick from the switcher, by order id. */
  anchorOverride?: string;
  /** Injectable so evals can build a wardrobe the seed catalogue doesn't hold. */
  catalogue?: Product[];
}

export interface EngineResult {
  state: RenderState;
  /** Tier 1's line. `null` whenever the state is `SILENT`. */
  sentence: string | null;
  anchor: AnchorCandidate | null;
  /** Every eligible garment, ranked identically — this is the switcher, and it
   *  is what makes the wardrobe visible as an asset (`architectureplan.md` §7.2). */
  candidates: AnchorCandidate[];
  /** A picker with one option looks broken (`edgecase.md` §5). */
  showSwitcher: boolean;
  claims: Claim[];
  /** Every comparable axis, including the ones the sentence dropped — Tier 2's
   *  bars read from here, capped at three rows by the component. */
  deltas: AxisDelta[];
  colour: ColourDelta | null;
  axesUsed: ClaimSource[];
  /** The weakest confidence in the sentence. Never below `medium`. */
  confidence: Confidence | null;
  /** Why this state, in one line. Rendered by the debug overlay. */
  reason: string;
  trace: Trace;
}
