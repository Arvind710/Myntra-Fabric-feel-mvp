"use client";

import { useState } from "react";
import { BottomNav } from "@/components/shell/BottomNav";
import { SHOPPABLE } from "@/data/products";
import { categoryLabel } from "@/lib/categories";
import type { CategoryId } from "@/data/types";
import {
  applySort,
  ListingHeader,
  ProductGrid,
  SortBar,
  SortSheet,
  type SortId,
} from "./parts";

/**
 * `/c/[slug]` — the category listing (`architectureplan.md` §5).
 *
 * Reached from the home feed's `Shop By Category` tiles, from the wishlist's
 * `Similar` button on an out-of-stock card, and from a search result's own
 * category. Those three entry points are why it exists: each of them was a mark
 * before this screen did, and P5's job is to turn the marks whose screens it
 * builds back into controls.
 *
 * **Apparel only.** The grid is over `SHOPPABLE`, so `/c/personal-care` renders
 * an honestly empty listing rather than a beard trimmer — the storefront sells
 * apparel and the history remembers everything (`data/products.ts`).
 */
export function ListingScreen({ category }: { category: CategoryId }) {
  const [sort, setSort] = useState<SortId>("Recommended");
  const [sorting, setSorting] = useState(false);

  const products = applySort(
    SHOPPABLE.filter((product) => product.category === category),
    sort,
  );

  return (
    <div className="ls" data-testid="listing" data-category={category}>
      <ListingHeader title={categoryLabel(category)} count={products.length}>
        <SortBar sort={sort} onOpenSort={() => setSorting(true)} />
      </ListingHeader>

      <ProductGrid products={products} />

      {sorting && (
        <SortSheet sort={sort} onPick={setSort} onClose={() => setSorting(false)} />
      )}

      <BottomNav />
    </div>
  );
}
