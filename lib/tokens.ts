/**
 * The token manifest.
 *
 * `app/tokens.css` is the source of truth for token *values*. This file is the
 * source of truth for which tokens exist, how they group, and which of them are
 * traceable to the verified palette in `reference-capture.md` §3.
 *
 * Two evals consume it, which is the point: `tests/unit/tokens.test.ts` checks
 * it against the CSS, and E0's browser half reads every one of these off a real
 * screen. A token added to the stylesheet and not to this list fails the eval,
 * and vice versa. (It also fed `/_specimen`, the dev-only proof surface, until
 * P7 deleted that route.)
 */

export type TokenGroup =
  | "Commerce · pink"
  | "Text"
  | "Grey ramp"
  | "Surfaces"
  | "Status"
  | "Discount"
  | "Overlays"
  | "Intelligence · violet";

export interface ColourToken {
  /** Custom property name, without the leading `--`. */
  name: string;
  group: TokenGroup;
  /** What it is for — the record of intent behind a colour with no other name. */
  role: string;
  /**
   * `verified` — the value appears in the production palette table
   * (`reference-capture.md` §3).
   * `reconstructed` — read off a screenshot, not recovered from the bundle.
   * The violet family is the whole of this category, and correcting it is the
   * first thing to do if a real value ever surfaces.
   */
  provenance: "verified" | "reconstructed";
}

export const COLOUR_TOKENS: ColourToken[] = [
  { name: "myntra-pink", group: "Commerce · pink", role: "Primary CTA, links, active states", provenance: "verified" },
  { name: "myntra-pink-alt", group: "Commerce · pink", role: "Second pink in production — legacy drift, kept as evidence", provenance: "verified" },

  { name: "text-primary", group: "Text", role: "Most-used text colour on the page", provenance: "verified" },
  { name: "text-heading", group: "Text", role: "Headings and strong text", provenance: "verified" },
  { name: "text-secondary", group: "Text", role: "Secondary text", provenance: "verified" },
  { name: "text-muted", group: "Text", role: "Muted text, sub-lines", provenance: "verified" },

  { name: "grey-900", group: "Grey ramp", role: "Near-black, deep surfaces", provenance: "verified" },
  { name: "grey-700", group: "Grey ramp", role: "Grey ramp", provenance: "verified" },
  { name: "grey-600", group: "Grey ramp", role: "Grey ramp", provenance: "verified" },
  { name: "grey-500", group: "Grey ramp", role: "Grey ramp", provenance: "verified" },
  { name: "grey-400", group: "Grey ramp", role: "Grey ramp — same value as text-muted", provenance: "verified" },
  { name: "grey-300", group: "Grey ramp", role: "Disabled / inactive", provenance: "verified" },
  { name: "grey-200", group: "Grey ramp", role: "Borders and rules", provenance: "verified" },
  { name: "grey-100", group: "Grey ramp", role: "Alt background", provenance: "verified" },
  { name: "grey-50", group: "Grey ramp", role: "Page background", provenance: "verified" },

  { name: "surface", group: "Surfaces", role: "Cards, sheets, bars", provenance: "verified" },
  { name: "background", group: "Surfaces", role: "Page background", provenance: "verified" },
  { name: "background-alt", group: "Surfaces", role: "Alt background, desktop ground", provenance: "verified" },
  { name: "border", group: "Surfaces", role: "Borders and rules", provenance: "verified" },
  { name: "disabled", group: "Surfaces", role: "Disabled controls", provenance: "verified" },

  { name: "success", group: "Status", role: "Success green", provenance: "verified" },
  { name: "accent-orange", group: "Status", role: "Orange accent, low stock", provenance: "verified" },
  { name: "accent-amber", group: "Status", role: "Amber accent", provenance: "verified" },

  { name: "discount-grid", group: "Discount", role: "Orange — home grid, carousels, listing", provenance: "verified" },
  { name: "discount-wishlist", group: "Discount", role: "Green — wishlist only. The inconsistency is deliberate", provenance: "verified" },

  { name: "overlay-strong", group: "Overlays", role: "rgba(0,0,0,.5)", provenance: "verified" },
  { name: "overlay-soft", group: "Overlays", role: "rgba(0,0,0,.4)", provenance: "verified" },
  { name: "overlay-navy", group: "Overlays", role: "rgba(40,44,63,.8)", provenance: "verified" },
  { name: "overlay-navy-faint", group: "Overlays", role: "rgba(40,44,63,.18)", provenance: "verified" },
  { name: "overlay-grey-faint", group: "Overlays", role: "rgba(148,150,159,.3)", provenance: "verified" },

  { name: "violet-ink", group: "Intelligence · violet", role: "Indigo bold — the verdict's own text", provenance: "reconstructed" },
  { name: "violet", group: "Intelligence · violet", role: "Primary violet — icon tiles, bars", provenance: "reconstructed" },
  { name: "violet-pill", group: "Intelligence · violet", role: "Lavender pill fill", provenance: "reconstructed" },
  { name: "violet-card", group: "Intelligence · violet", role: "Lavender card ground — Tier 1", provenance: "reconstructed" },
  { name: "violet-ring", group: "Intelligence · violet", role: "Lavender ring on the selected size chip", provenance: "reconstructed" },
];

export const TOKEN_GROUPS: TokenGroup[] = [
  "Commerce · pink",
  "Text",
  "Grey ramp",
  "Surfaces",
  "Status",
  "Discount",
  "Overlays",
  "Intelligence · violet",
];

/**
 * The verified palette, lowercased, from `reference-capture.md` §3 — the hex
 * table plus the five overlays. A colour token whose value is not in here is
 * either a mistake or a deliberate reconstruction, and the eval makes you say
 * which.
 */
export const VERIFIED_PALETTE: string[] = [
  "#3e4152",
  "#0b021c",
  "#282c3f",
  "#ff3e6c",
  "#94969f",
  "#f5f5f6",
  "#03a685",
  "#ff3f6c",
  "#f06023",
  "#ffffff",
  "#ff912e",
  "#f6f7f8",
  "#535766",
  "#eaeaec",
  "#9fa0a9",
  "#696b79",
  "#7e818c",
  "#d4d5d8",
  "rgba(0, 0, 0, 0.5)",
  "rgba(0, 0, 0, 0.4)",
  "rgba(40, 44, 63, 0.8)",
  "rgba(40, 44, 63, 0.18)",
  "rgba(148, 150, 159, 0.3)",
];
