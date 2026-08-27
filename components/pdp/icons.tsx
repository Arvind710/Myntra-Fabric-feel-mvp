/**
 * The icon set, drawn rather than imported.
 *
 * Myntra's app uses a single-weight line set with rounded joins, and the tell in
 * a mock is always the icons: mismatched weights read as "a website that looks
 * like Myntra" from across the room, which is the failure `evals.md` §6.4's
 * squint test is written to catch. So they are all one family here — 24×24,
 * 1.6 stroke, currentColor — and every one that carries meaning takes its colour
 * from the token layer through `currentColor` rather than declaring its own.
 *
 * The two exceptions are marked: the Myntra wordmark and the MEGA DEAL stamp are
 * brand artwork, not iconography, and they carry their own fills.
 */
import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Icon({ size = 24, children, ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const ArrowLeft = (p: IconProps) => (
  <Icon {...p}>
    <path d="M19 12H5" />
    <path d="m11 6-6 6 6 6" />
  </Icon>
);

export const Search = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m20 20-4.2-4.2" />
  </Icon>
);

export const Heart = ({ filled, ...p }: IconProps & { filled?: boolean }) => (
  <Icon {...p} fill={filled ? "currentColor" : "none"}>
    <path d="M12 20.2 4.6 13a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9A4.6 4.6 0 0 1 19.4 13Z" />
  </Icon>
);

export const Bag = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5.5 8h13l-1 12h-11Z" />
    <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
  </Icon>
);

/** The 360° spin control — a phone rocking between two positions. */
export const Spin = (p: IconProps) => (
  <Icon {...p}>
    <rect x="9" y="4" width="6" height="16" rx="1.6" />
    <path d="M6 8.5a7 7 0 0 0 0 7" />
    <path d="M18 8.5a7 7 0 0 1 0 7" />
  </Icon>
);

export const Share = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="18" cy="5.5" r="2.5" />
    <circle cx="6" cy="12" r="2.5" />
    <circle cx="18" cy="18.5" r="2.5" />
    <path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1" />
  </Icon>
);

export const ChevronRight = (p: IconProps) => (
  <Icon {...p}>
    <path d="m9 5 7 7-7 7" />
  </Icon>
);

export const ChevronDown = (p: IconProps) => (
  <Icon {...p}>
    <path d="m5 9 7 7 7-7" />
  </Icon>
);

export const Pin = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z" />
    <circle cx="12" cy="10" r="2.4" />
  </Icon>
);

export const Star = (p: IconProps) => (
  <Icon {...p} fill="currentColor" stroke="none">
    <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1.1 5.9-5.3-2.9-5.3 2.9 1.1-5.9L3.5 9.7l5.9-.8Z" />
  </Icon>
);

export const CheckCircle = (p: IconProps) => (
  <Icon {...p} fill="currentColor" stroke="none">
    <circle cx="12" cy="12" r="9" />
    <path
      d="m8 12.2 2.6 2.6L16 9.4"
      fill="none"
      stroke="var(--surface)"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Icon>
);

/** Pay on Delivery — notes with a green tick badge. */
export const Wallet = (p: IconProps) => (
  <Icon {...p}>
    <rect x="2.8" y="6.5" width="15" height="9" rx="1.6" />
    <circle cx="10.3" cy="11" r="2.2" />
    <circle cx="17.5" cy="17" r="4" stroke="var(--success)" />
    <path d="m15.8 17 1.2 1.2 2.4-2.5" stroke="var(--success)" />
  </Icon>
);

/** Returns and exchange — two arrows, with the same green tick badge. */
export const Exchange = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3 8.6h11.5M11.5 5.6 14.5 8.6l-3 3" />
    <path d="M14 14.4H3M6 11.4l-3 3 3 3" />
    <circle cx="17.5" cy="17" r="4" stroke="var(--success)" />
    <path d="m15.8 17 1.2 1.2 2.4-2.5" stroke="var(--success)" />
  </Icon>
);

/** The provenance mark Myntra uses on AI-derived copy (`reference-capture.md` §23). */
export const Sparkle = (p: IconProps) => (
  <Icon {...p} fill="currentColor" stroke="none">
    <path d="M13 2.5 14.7 7 19 8.8l-4.3 1.7L13 15l-1.7-4.5L7 8.8 11.3 7Z" />
    <path d="M6.5 14.5 7.4 17l2.4 1-2.4 1-.9 2.5-.9-2.5L3.2 18l2.4-1Z" />
  </Icon>
);

export const CreditCard = (p: IconProps) => (
  <Icon {...p}>
    <rect x="2.8" y="5.5" width="18.4" height="13" rx="2" />
    <path d="M2.8 9.8h18.4" />
  </Icon>
);

/**
 * The wardrobe, on Tier 1's invitation card — a hanger, not a sparkle. Myntra's
 * own invitation card leads with a domain glyph (a tape measure for size) and
 * keeps the sparkle for the pill, so this one leads with a garment.
 */
export const Hanger = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 10V8.6a2.1 2.1 0 1 1 2.1-2.1" />
    <path d="m12 10-8.1 5.6c-.9.6-.5 2 .6 2h15c1.1 0 1.5-1.4.6-2L12 10Z" />
  </Icon>
);

/* The two trust seals under the content card — artwork, not icons. */

export function SealOriginal() {
  return (
    <svg viewBox="0 0 48 48" width={50} height={50} aria-hidden="true" focusable="false">
      <path
        d="M24 3.5 29 7l6-.6 1.6 5.8 5 3.4-2 5.7 2 5.7-5 3.4L35 36l-6-.6-5 3.5-5-3.5-6 .6-1.6-5.8-5-3.4 2-5.7-2-5.7 5-3.4L13 6.4l6 .6Z"
        fill="none"
        stroke="var(--success)"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <rect
        x="7"
        y="18.5"
        width="34"
        height="10"
        rx="2"
        transform="rotate(-12 24 23.5)"
        fill="var(--myntra-pink)"
      />
      <text
        x="24"
        y="27"
        transform="rotate(-12 24 23.5)"
        textAnchor="middle"
        fontSize="7"
        fontWeight="700"
        fill="var(--surface)"
        fontFamily="var(--font-myntra)"
      >
        ORIGINAL
      </text>
    </svg>
  );
}

export function SealChecked() {
  return (
    <svg viewBox="0 0 48 48" width={50} height={50} aria-hidden="true" focusable="false">
      <path
        d="M24 3.5 29 7l6-.6 1.6 5.8 5 3.4-2 5.7 2 5.7-5 3.4L35 36l-6-.6-5 3.5-5-3.5-6 .6-1.6-5.8-5-3.4 2-5.7-2-5.7 5-3.4L13 6.4l6 .6Z"
        fill="none"
        stroke="var(--violet-ring)"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <circle cx="24" cy="21.5" r="10.5" fill="var(--violet-card)" />
      <path
        d="m18.5 21.8 3.8 3.8 7.4-8"
        fill="none"
        stroke="var(--myntra-pink)"
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="m14 34 4 8 4.5-4.5L27 42l4-8Z" fill="var(--myntra-pink)" />
    </svg>
  );
}

/* ------------------------------------------------------------------ *
 * Tier 2's evidence tiles — one per axis, in the violet family
 * ------------------------------------------------------------------ */

/** A balance, so it can never be mistaken for the bag icon in the top bar. */
export const AxisWeight = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 5v14M7 19h10" />
    <path d="M4 9h16" />
    <path d="M4 9 1.6 14.4a2.9 2.9 0 0 0 4.8 0Z" />
    <path d="M20 9l2.4 5.4a2.9 2.9 0 0 1-4.8 0Z" />
    <circle cx="12" cy="5" r="1.4" />
  </Icon>
);

export const AxisThickness = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3.5" y="6" width="17" height="4" rx="1" />
    <rect x="3.5" y="13" width="17" height="6" rx="1" />
  </Icon>
);

export const AxisStretch = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 12h16" />
    <path d="m7.5 8.5-3 3.5 3 3.5M16.5 8.5l3 3.5-3 3.5" />
  </Icon>
);

export const AxisOpacity = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="8" />
    <path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor" stroke="none" />
  </Icon>
);

export const AxisStructure = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 7c3 0 3 4 6 4s3-4 6-4 3 4 4 4" />
    <path d="M4 15c3 0 3 4 6 4s3-4 6-4 3 4 4 4" />
  </Icon>
);

export const AxisSurface = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 8h16M4 12h16M4 16h16" />
    <path d="M8 6v12M16 6v12" opacity={0.45} />
  </Icon>
);

export const AxisColour = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="8" />
    <path d="M12 4v16" />
    <path d="M12 4a8 8 0 0 1 0 16" fill="currentColor" stroke="none" opacity={0.35} />
  </Icon>
);

/* ------------------------------------------------------------------ *
 * Brand artwork — not iconography, and the only fills declared inline
 * ------------------------------------------------------------------ */

/**
 * The Myntra mark in the search field. Two peaks under one gradient, which is
 * the shape the eye recognises at 20px; it is a likeness for a mock of Myntra's
 * own app, not a reproduction of the trademark file.
 */
export function MyntraMark({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 24" width={size} height={size} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="myntra-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f13ab1" />
          <stop offset="45%" stopColor="#f05524" />
          <stop offset="100%" stopColor="#fd913c" />
        </linearGradient>
      </defs>
      <path
        d="M2 21 6.5 4c2.6-1 4.6-.2 5.7 2.2L16 14l3.8-7.8C20.9 3.8 22.9 3 25.5 4L30 21c-2.8.9-4.9-.1-5.7-2.7l-1.5-5-3.4 6.6c-1.1 2.2-3.6 2.2-4.8 0l-3.4-6.6-1.5 5C8.9 20.9 6.8 21.9 4 21Z"
        fill="url(#myntra-mark)"
      />
    </svg>
  );
}

/**
 * The MEGA DEAL stamp. A rotated foil badge in the commerce palette — pink and
 * orange are the two verified accents it sits between (`reference-capture.md` §3).
 */
export function MegaDealStamp() {
  return (
    <span className="mega-stamp" aria-hidden="true">
      <span>MEGA</span>
      <span>DEAL</span>
    </span>
  );
}

export const AXIS_ICON = {
  weight: AxisWeight,
  thickness: AxisThickness,
  stretch: AxisStretch,
  opacity: AxisOpacity,
  structure: AxisStructure,
  surface: AxisSurface,
  colour: AxisColour,
} as const;

/* ------------------------------------------------------------------ *
 * P4 — the spine. Top bar, bottom bar, grid card, bag and checkout.
 * Same family: 24×24, 1.6 stroke, currentColor.
 * ------------------------------------------------------------------ */

export const Mic = (p: IconProps) => (
  <Icon {...p}>
    <rect x="9" y="2.5" width="6" height="11" rx="3" />
    <path d="M5.5 11a6.5 6.5 0 0 0 13 0" />
    <path d="M12 17.5V21" />
  </Icon>
);

export const Camera = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3 8.5h3l1.5-2.5h9L18 8.5h3v11H3z" />
    <circle cx="12" cy="13.5" r="3.4" />
  </Icon>
);

export const Bell = (p: IconProps) => (
  <Icon {...p}>
    <path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6" />
    <path d="M13.7 20a2 2 0 0 1-3.4 0" />
  </Icon>
);

export const Person = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="8" r="3.6" />
    <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
  </Icon>
);

export const Grid = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3.5" y="3.5" width="7" height="7" rx="1.4" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="1.4" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="1.4" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="1.4" />
  </Icon>
);

export const Sort = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 7h10M4 12h7M4 17h4" />
    <path d="M17 7v10M17 17l3-3M17 17l-3-3" />
  </Icon>
);

export const Trash = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 6.5h16" />
    <path d="M9.5 6.5V4.5h5v2" />
    <path d="M6.5 6.5 7.5 20h9l1-13.5" />
  </Icon>
);

export const Plus = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

export const Minus = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 12h14" />
  </Icon>
);

export const Check = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4.5 12.5 9.5 17.5 19.5 6.5" />
  </Icon>
);

export const Coin = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M13.6 9.2a2.6 2.6 0 0 0-3.6.6c-.8 1.2-.2 2.4 1.4 2.9 1.6.5 2.2 1.7 1.4 2.9a2.6 2.6 0 0 1-3.6.6" />
    <path d="M12 7.4v9.2" />
  </Icon>
);

export const Truck = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2.5 6.5h11v10h-11z" />
    <path d="M13.5 10h4l4 3.4v3.1h-8z" />
    <circle cx="7" cy="18.5" r="1.8" />
    <circle cx="17" cy="18.5" r="1.8" />
  </Icon>
);

/*
 * The six home-screen category circles (`reference-capture.md` §13).
 *
 * Myntra draws these as illustrations. We hold Myntra's product photography but
 * none of its marketing artwork, and a circle labelled `Footwear` showing a pair
 * of jeans is a worse lie than a line glyph is a simplification — so the circles
 * are drawn in the same family as every other icon here.
 */

export const House = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 10.5 12 4l8 6.5V20H4z" />
    <path d="M9.5 20v-5.5h5V20" />
  </Icon>
);

export const Shoe = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2.5 16.5h19v3h-19z" />
    <path d="M2.5 16.5v-5l4-1 2.5 2.5h4l4.5 2.5a3 3 0 0 1 2 1z" />
  </Icon>
);

export const Watch = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="4.8" />
    <path d="M9 7.2 9.5 3h5l.5 4.2M9 16.8l.5 4.2h5l.5-4.2" />
  </Icon>
);

export const Tag = (p: IconProps) => (
  <Icon {...p}>
    <path d="M11.5 3H3v8.5L12.5 21 21 12.5z" />
    <path d="M7 7h.01" />
  </Icon>
);

/* ------------------------------------------------------------------ *
 * P5 — the breadth screens
 *
 * Wishlist, orders, profile, listing and search. Same family as everything
 * above: 24×24, 1.6 stroke, rounded joins, currentColor.
 * ------------------------------------------------------------------ */

export const Pencil = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17v3Z" />
    <path d="M15 6.5 17.5 9" />
  </Icon>
);

export const Bolt = (p: IconProps) => (
  <Icon {...p}>
    <path d="M13 3 5 13.5h5.5L11 21l8-10.5h-5.5L13 3Z" />
  </Icon>
);

export const Filter = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 6h16M7 12h10M10 18h4" />
  </Icon>
);

export const Cross = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Icon>
);

/** A refund: money coming back. Used on the `Refund Credited` status header. */
export const Return = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 9h11a5 5 0 0 1 0 10h-4" />
    <path d="M8 5 4 9l4 4" />
  </Icon>
);

export const Gift = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3.5 9.5h17V13h-17z" />
    <path d="M5 13v7h14v-7" />
    <path d="M12 9.5V20" />
    <path d="M12 9.5S10.5 4 8 4a2 2 0 0 0 0 5.5h4Zm0 0S13.5 4 16 4a2 2 0 0 1 0 5.5h-4Z" />
  </Icon>
);

export const Ticket = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3.5 8.5V6.5h17v2a2.5 2.5 0 0 0 0 7v2h-17v-2a2.5 2.5 0 0 0 0-7Z" />
    <path d="M13 6.5v11" strokeDasharray="2 2.2" />
  </Icon>
);

export const Trophy = (p: IconProps) => (
  <Icon {...p}>
    <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" />
    <path d="M8 5.5H5.5v1a3.5 3.5 0 0 0 3 3.4M16 5.5h2.5v1a3.5 3.5 0 0 1-3 3.4" />
    <path d="M12 13v3.5M9 20h6l-.5-3.5h-5L9 20Z" />
  </Icon>
);

export const Headset = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2" />
    <path d="M4.5 13h2v5h-2a1.5 1.5 0 0 1-1.5-1.5v-2A1.5 1.5 0 0 1 4.5 13Z" />
    <path d="M19.5 13h-2v5h2a1.5 1.5 0 0 0 1.5-1.5v-2a1.5 1.5 0 0 0-1.5-1.5Z" />
    <path d="M17.5 18v.5a2.5 2.5 0 0 1-2.5 2.5h-2" />
  </Icon>
);

export const Gear = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 3v2.2M12 18.8V21M21 12h-2.2M5.2 12H3M18.4 5.6 16.8 7.2M7.2 16.8l-1.6 1.6M18.4 18.4l-1.6-1.6M7.2 7.2 5.6 5.6" />
  </Icon>
);

export const Doc = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 3h8l4 4v14H6z" />
    <path d="M14 3v4h4" />
    <path d="M9 12h6M9 16h6" />
  </Icon>
);

export const Rupee = (p: IconProps) => (
  <Icon {...p}>
    <path d="M8 5h8M8 9h8M14.5 5c1.8 0 3 1.6 3 3.4S16.3 12 14.5 12H8l7 7" />
  </Icon>
);

/* ------------------------------------------------------------------ *
 * Garment glyphs — one per listing category
 *
 * The wishlist's circle filters and the listing header need a mark for each
 * category. They are **drawn, never photographed**, for the same reason the
 * home screen's category circles are (`CLAUDE.md`, P4): a circle labelled
 * `Kurtas` showing a photograph of the one kurta in the catalogue is a worse
 * lie than a glyph is a simplification.
 * ------------------------------------------------------------------ */

export const GlyphJeans = (p: IconProps) => (
  <Icon {...p}>
    <path d="M8 3h8l1 18h-4l-1-9-1 9H7L8 3Z" />
    <path d="M8.2 7h7.6" />
  </Icon>
);

export const GlyphTee = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9 3 4 6l2 3.5 1.5-1V21h9V8.5L18 9.5 20 6l-5-3" />
    <path d="M9 3a3 3 0 0 0 6 0" />
  </Icon>
);

export const GlyphShirt = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9 3 4 6l2 3.5 1.5-1V21h9V8.5L18 9.5 20 6l-5-3" />
    <path d="M9 3l3 3 3-3" />
    <path d="M12 6v13" />
  </Icon>
);

export const GlyphSweatshirt = (p: IconProps) => (
  <Icon {...p}>
    <path d="M8.5 3 4 6.5 6 12l1.5-1V21h9V11l1.5 1 2-5.5L15.5 3" />
    <path d="M9 3a3.2 3.2 0 0 0 6 0" />
    <path d="M12 6.5v3" />
  </Icon>
);

export const GlyphTrackpants = (p: IconProps) => (
  <Icon {...p}>
    <path d="M7.5 3h9l.5 18h-3.5L12 11l-1.5 10H7L7.5 3Z" />
    <path d="M7.6 6.5h8.8" />
  </Icon>
);

export const GlyphKurta = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9 3 5 6l1.8 3.6L8 8.8V21h8V8.8l1.2.8L19 6l-4-3" />
    <path d="M9 3l3 2.6L15 3" />
    <path d="M12 5.6V15" />
  </Icon>
);

export const GlyphGrooming = (p: IconProps) => (
  <Icon {...p}>
    <path d="M8 3h8v4H8z" />
    <path d="M9 7h6v4l-1 10h-4l-1-10V7Z" />
    <path d="M9.5 3V1.6M12 3V1.6M14.5 3V1.6" />
  </Icon>
);
