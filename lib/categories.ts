/**
 * How a listing category is named and drawn.
 *
 * Three screens print these — the home feed's `Shop By Category`, the wishlist's
 * circle filters and the listing header — and three copies of "track-pants
 * renders as Track Pants" is how one of them ends up saying something else in
 * front of the room.
 *
 * The label is the shopper's, not the slug's. The glyph is drawn rather than
 * photographed, for the reason `CLAUDE.md` records about the home screen's
 * circles: a category circle showing a photograph of one garment claims the
 * category is that garment.
 */

import type { CategoryId } from "@/data/types";
import {
  GlyphGrooming,
  GlyphJeans,
  GlyphKurta,
  GlyphShirt,
  GlyphSweatshirt,
  GlyphTee,
  GlyphTrackpants,
} from "@/components/pdp/icons";

export const CATEGORY_LABEL: Record<CategoryId, string> = {
  jeans: "Jeans",
  tshirts: "T-Shirts",
  shirts: "Shirts",
  sweatshirts: "Sweatshirts",
  "track-pants": "Track Pants",
  kurtas: "Kurtas",
  "personal-care": "Personal Care",
};

type Glyph = (props: { size?: number }) => React.ReactElement;

export const CATEGORY_GLYPH: Record<CategoryId, Glyph> = {
  jeans: GlyphJeans,
  tshirts: GlyphTee,
  shirts: GlyphShirt,
  sweatshirts: GlyphSweatshirt,
  "track-pants": GlyphTrackpants,
  kurtas: GlyphKurta,
  "personal-care": GlyphGrooming,
};

export function categoryLabel(id: CategoryId): string {
  return CATEGORY_LABEL[id] ?? id;
}
