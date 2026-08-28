/**
 * The production URL as a QR code — `architectureplan.md` §12, settled at P7.
 *
 * Generated once, committed, and never fetched: the artefact makes no network
 * call at runtime, so a hosted QR image would be both a dependency and a way
 * for the code beside the phone to stop resolving mid-presentation.
 *
 * How it was made, so it can be remade if the URL ever changes — which it must
 * not, because the URL goes in the deck once:
 *
 *     npm i -D qrcode
 *     QR.create(URL, { errorCorrectionLevel: "M" })  →  a 29×29 module grid
 *
 * Each row's runs of dark modules become one horizontal bar in the path, which
 * is why this is one `d` string rather than 841 rects. The dependency was
 * removed again afterwards; nothing in the build needs it.
 *
 * Verified twice rather than assumed, because a code that does not scan is
 * worse in the room than no code at all. First the grid was rasterised at
 * Myntra's own near-black (`--grey-900`, #0b021c) on white and decoded with
 * jsQR — the near-black matters, since a QR need not be pure black to scan and
 * an off-palette colour would fail the token eval. Then a screenshot of the
 * running page was decoded the same way, which is the claim that counts: what
 * a camera sees is the rendered SVG, not this string.
 */

/** The URL this code encodes. Assert against it rather than trusting the path. */
export const QR_URL = "https://myntra-fabric-mvp.vercel.app";

/** Modules per side, excluding the quiet zone. */
export const QR_SIZE = 29;

/**
 * The mandatory light margin, in modules. A scanner needs it to find the
 * code's edges, and relying on the card's own padding to supply it would make
 * scanning depend on a layout decision — so it is baked into the viewBox and
 * travels with the code wherever it is drawn.
 */
export const QR_QUIET = 4;

/**
 * Quiet zone included: 29 modules of code inside 37 of box. Draw at a multiple
 * of 37 so every module lands on a whole pixel — at a fractional scale the
 * renderer rounds some modules wider than others, which is exactly the
 * distortion a scanner has to work around.
 */
export const QR_VIEWBOX = "-4 -4 37 37";

/** One path, in module units. */
export const QR_PATH =
  "M0 0h7v1h-7zM9 0h1v1h-1zM13 0h1v1h-1zM15 0h1v1h-1zM17 0h4v1h-4zM22 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM12 1h4v1h-4zM20 1h1v1h-1zM22 1h1v1h-1zM28 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM8 2h1v1h-1zM10 2h2v1h-2zM13 2h1v1h-1zM15 2h1v1h-1zM20 2h1v1h-1zM22 2h1v1h-1zM24 2h3v1h-3zM28 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM8 3h2v1h-2zM11 3h1v1h-1zM14 3h4v1h-4zM19 3h1v1h-1zM22 3h1v1h-1zM24 3h3v1h-3zM28 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM8 4h3v1h-3zM16 4h1v1h-1zM19 4h1v1h-1zM22 4h1v1h-1zM24 4h3v1h-3zM28 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM8 5h2v1h-2zM11 5h1v1h-1zM15 5h1v1h-1zM17 5h1v1h-1zM20 5h1v1h-1zM22 5h1v1h-1zM28 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM20 6h1v1h-1zM22 6h7v1h-7zM8 7h2v1h-2zM14 7h2v1h-2zM18 7h2v1h-2zM0 8h1v1h-1zM2 8h5v1h-5zM9 8h2v1h-2zM15 8h3v1h-3zM22 8h5v1h-5zM0 9h1v1h-1zM2 9h1v1h-1zM8 9h1v1h-1zM11 9h1v1h-1zM13 9h2v1h-2zM16 9h1v1h-1zM19 9h2v1h-2zM22 9h3v1h-3zM28 9h1v1h-1zM0 10h1v1h-1zM2 10h2v1h-2zM5 10h4v1h-4zM11 10h1v1h-1zM13 10h4v1h-4zM18 10h1v1h-1zM20 10h2v1h-2zM24 10h1v1h-1zM1 11h1v1h-1zM4 11h2v1h-2zM7 11h1v1h-1zM9 11h3v1h-3zM13 11h1v1h-1zM15 11h1v1h-1zM18 11h1v1h-1zM21 11h5v1h-5zM27 11h1v1h-1zM0 12h1v1h-1zM2 12h1v1h-1zM4 12h1v1h-1zM6 12h1v1h-1zM8 12h1v1h-1zM14 12h2v1h-2zM17 12h3v1h-3zM23 12h1v1h-1zM25 12h2v1h-2zM0 13h3v1h-3zM4 13h2v1h-2zM7 13h2v1h-2zM11 13h1v1h-1zM16 13h9v1h-9zM28 13h1v1h-1zM0 14h1v1h-1zM2 14h1v1h-1zM6 14h1v1h-1zM8 14h3v1h-3zM15 14h1v1h-1zM17 14h1v1h-1zM21 14h1v1h-1zM25 14h2v1h-2zM2 15h2v1h-2zM5 15h1v1h-1zM7 15h1v1h-1zM9 15h1v1h-1zM12 15h1v1h-1zM14 15h1v1h-1zM16 15h1v1h-1zM18 15h2v1h-2zM23 15h1v1h-1zM27 15h1v1h-1zM1 16h2v1h-2zM5 16h5v1h-5zM17 16h1v1h-1zM20 16h2v1h-2zM25 16h2v1h-2zM0 17h2v1h-2zM4 17h1v1h-1zM8 17h2v1h-2zM13 17h2v1h-2zM19 17h6v1h-6zM26 17h1v1h-1zM28 17h1v1h-1zM0 18h1v1h-1zM2 18h2v1h-2zM5 18h2v1h-2zM8 18h1v1h-1zM12 18h4v1h-4zM17 18h1v1h-1zM22 18h3v1h-3zM26 18h1v1h-1zM0 19h1v1h-1zM2 19h2v1h-2zM7 19h1v1h-1zM9 19h3v1h-3zM13 19h1v1h-1zM15 19h2v1h-2zM18 19h2v1h-2zM27 19h1v1h-1zM0 20h1v1h-1zM2 20h2v1h-2zM6 20h4v1h-4zM11 20h1v1h-1zM14 20h1v1h-1zM17 20h1v1h-1zM20 20h5v1h-5zM26 20h3v1h-3zM8 21h3v1h-3zM16 21h1v1h-1zM18 21h1v1h-1zM20 21h1v1h-1zM24 21h5v1h-5zM0 22h7v1h-7zM10 22h3v1h-3zM15 22h2v1h-2zM19 22h2v1h-2zM22 22h1v1h-1zM24 22h3v1h-3zM0 23h1v1h-1zM6 23h1v1h-1zM8 23h3v1h-3zM12 23h1v1h-1zM14 23h3v1h-3zM19 23h2v1h-2zM24 23h1v1h-1zM27 23h1v1h-1zM0 24h1v1h-1zM2 24h3v1h-3zM6 24h1v1h-1zM8 24h3v1h-3zM12 24h1v1h-1zM15 24h1v1h-1zM17 24h1v1h-1zM20 24h5v1h-5zM26 24h1v1h-1zM0 25h1v1h-1zM2 25h3v1h-3zM6 25h1v1h-1zM8 25h1v1h-1zM10 25h1v1h-1zM12 25h1v1h-1zM14 25h1v1h-1zM16 25h1v1h-1zM19 25h1v1h-1zM23 25h1v1h-1zM25 25h4v1h-4zM0 26h1v1h-1zM2 26h3v1h-3zM6 26h1v1h-1zM8 26h1v1h-1zM13 26h6v1h-6zM21 26h7v1h-7zM0 27h1v1h-1zM6 27h1v1h-1zM11 27h1v1h-1zM13 27h1v1h-1zM18 27h1v1h-1zM20 27h1v1h-1zM23 27h3v1h-3zM27 27h1v1h-1zM0 28h7v1h-7zM8 28h8v1h-8zM17 28h1v1h-1zM19 28h1v1h-1zM21 28h3v1h-3zM26 28h1v1h-1z";
