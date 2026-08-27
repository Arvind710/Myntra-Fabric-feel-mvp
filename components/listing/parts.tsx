"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { GridCard } from "@/components/shell/ProductCard";
import type { Product } from "@/data/types";
import { ArrowLeft, Bag, ChevronDown, Filter, Heart, Sort } from "@/components/pdp/icons";

/**
 * The furniture the listing and the search results share.
 *
 * `architectureplan.md` §5: *one grid component serves home, listing and
 * search — the boundary between them is softer in this app than a route table
 * suggests.* Home terminates in a sticky filter bar and an endless grid, and a
 * category listing is that ending with a title on it.
 */

export function ListingHeader({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children?: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <header className="ls-head">
      <div className="ls-head-row">
        <button
          type="button"
          className="ls-back"
          aria-label="Back"
          onClick={() => router.back()}
        >
          <ArrowLeft size={21} />
        </button>
        <span className="ls-title">
          <b>{title}</b>
          <i data-testid="listing-count">
            {count} {count === 1 ? "item" : "items"}
          </i>
        </span>
        <Link href="/wishlist" className="ls-head-icon" aria-label="Wishlist">
          <Heart size={21} />
        </Link>
        <Link href="/bag" className="ls-head-icon" aria-label="Bag">
          <Bag size={21} />
        </Link>
      </div>
      {children}
    </header>
  );
}

/**
 * Myntra's own sort vocabulary, in its own order.
 *
 * **Sort is functional; the filter chips beside it are marks.** That settles the
 * open item `implementationplan.md` §12 parks at P5 — *"listing filters
 * functional or visual-only"* — and it splits the bar rather than answering it
 * one way, for a reason that is about the data and not about effort.
 *
 * Sorting fifteen garments is honest: every ordering it can produce is a real
 * ordering of the whole catalogue, and `Price: Low to High` is the one control
 * on a listing anyone actually reaches for. Filtering fifteen garments is not:
 * a size, colour or brand filter over a catalogue this size empties the grid on
 * the second tap, and an empty listing in front of the room reads as a broken
 * app rather than as a small catalogue. So the filters render as marks, which
 * is what `architectureplan.md` §5 requires of anything not built — *there is
 * no such thing as an inert-but-clickable control in this build.*
 */
export const SORTS = [
  "Recommended",
  "What's New",
  "Popularity",
  "Price: High to Low",
  "Price: Low to High",
  "Customer Rating",
] as const;

export type SortId = (typeof SORTS)[number];

/** Pure and total: every sort is a deterministic reordering, ties broken by id. */
export function applySort(products: Product[], sort: SortId): Product[] {
  const byId = (a: Product, b: Product) => a.id.localeCompare(b.id);
  const sorted = [...products];
  switch (sort) {
    case "What's New":
      return sorted.sort((a, b) => b.styleId - a.styleId || byId(a, b));
    case "Popularity":
      return sorted.sort((a, b) => b.rating.count - a.rating.count || byId(a, b));
    case "Price: High to Low":
      return sorted.sort((a, b) => b.price - a.price || byId(a, b));
    case "Price: Low to High":
      return sorted.sort((a, b) => a.price - b.price || byId(a, b));
    case "Customer Rating":
      return sorted.sort((a, b) => b.rating.value - a.rating.value || byId(a, b));
    case "Recommended":
    default:
      return sorted;
  }
}

export function SortBar({
  sort,
  onOpenSort,
}: {
  sort: SortId;
  onOpenSort: () => void;
}) {
  return (
    <div className="ls-bar" data-testid="listing-bar">
      <button
        type="button"
        className="ls-chip ls-chip-live"
        data-on={sort !== "Recommended"}
        data-testid="sort-open"
        onClick={onOpenSort}
      >
        <Sort size={14} /> {sort === "Recommended" ? "Sort" : sort}
      </button>
      {/* Marks. See the note on SORTS above for why these do not filter. */}
      <span className="ls-chip">
        <Filter size={14} /> Filters
      </span>
      <span className="ls-chip">
        Size <ChevronDown size={13} />
      </span>
      <span className="ls-chip">
        Brand <ChevronDown size={13} />
      </span>
      <span className="ls-chip">
        Colour <ChevronDown size={13} />
      </span>
    </div>
  );
}

/**
 * The sort sheet. Myntra's bottom-sheet pattern, borrowed from `sheet.css` —
 * the same scrim and the same rounded panel the size and Feels Like sheets use,
 * because it is the app's one way of asking a question without leaving a screen.
 */
export function SortSheet({
  sort,
  onPick,
  onClose,
}: {
  sort: SortId;
  onPick: (sort: SortId) => void;
  onClose: () => void;
}) {
  return (
    <div className="sheet-layer" data-testid="sort-sheet">
      <div className="sheet-scrim" onClick={onClose} role="presentation" />
      <section className="sheet" role="dialog" aria-modal="true" aria-label="Sort by">
        <h2 className="ls-sort-title">SORT BY</h2>
        <ul className="ls-sort-list">
          {SORTS.map((option) => (
            <li key={option}>
              <button
                type="button"
                className="ls-sort-option"
                data-on={option === sort}
                data-testid={`sort-${option}`}
                onClick={() => {
                  onPick(option);
                  onClose();
                }}
              >
                {option}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <section className="grid-feed" data-testid="listing-grid">
      {products.map((product) => (
        <GridCard product={product} key={product.id} />
      ))}
    </section>
  );
}

export function NothingFound({ what }: { what: string }) {
  return (
    <div className="empty" data-testid="listing-empty">
      <p className="empty-title">No results for &ldquo;{what}&rdquo;</p>
      <p className="empty-body">
        Try a brand, a garment or a colour — Roadster, jeans, navy.
      </p>
      <Link href="/" className="empty-cta">
        Continue Shopping
      </Link>
    </div>
  );
}
