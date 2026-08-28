"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useBack } from "@/lib/useBack";
import { BottomNav } from "@/components/shell/BottomNav";
import { SHOPPABLE } from "@/data/products";
import { listingName } from "@/lib/listing";
import { categoryLabel } from "@/lib/categories";
import type { Product } from "@/data/types";
import {
  applySort,
  NothingFound,
  ProductGrid,
  SortBar,
  SortSheet,
  type SortId,
} from "./parts";
import { ArrowLeft, Cross, MyntraMark, Search } from "@/components/pdp/icons";

/**
 * `/search` — live search over the mock catalogue (`architectureplan.md` §5).
 *
 * The home screen's search field was a mark until this screen existed; it is
 * now the control that opens it, and the rotating placeholder that made the
 * home bar feel alive becomes the suggestion row here.
 *
 * **Everything is matched, and nothing is scored.** Brand, listing name,
 * category and colour, case-folded, substring. A catalogue of fifteen does not
 * need ranking, and inventing relevance weights would be inventing the one
 * thing this artefact is careful never to fake: a model.
 *
 * **The term lives in the URL, as `?q=`.** It used to be component state alone,
 * which meant opening a garment from the results and pressing back returned you
 * to an empty search field — the results you had just been reading, gone. The
 * page reads `?q=` on the server and hands it down, so a search URL arrives
 * with its results already in the HTML; the field is then driven by local state
 * so typing has no round trip in it, and each keystroke `replace`s the URL so
 * the history entry the back arrow returns to carries the term.
 */
export function SearchScreen({ initialQuery = "" }: { initialQuery?: string }) {
  const router = useRouter();
  /* Seeded from the URL by the server, then owned locally — a controlled input
     reading straight from the router would put a navigation between each
     keystroke and the character appearing. */
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState<SortId>("Recommended");
  const [sorting, setSorting] = useState(false);
  const goBack = useBack();

  const ask = useCallback(
    (term: string) => {
      setQuery(term);
      // `replace`, not `push`: typing six characters must not put six entries
      // behind the back arrow.
      router.replace(term.trim() ? `/search?q=${encodeURIComponent(term)}` : "/search", {
        scroll: false,
      });
    },
    [router],
  );

  const results = useMemo(() => applySort(search(query), sort), [query, sort]);
  const asked = query.trim();

  return (
    <div className="ls" data-testid="search">
      <header className="ls-head">
        <div className="ls-head-row ls-search-row">
          <button
            type="button"
            className="ls-back"
            aria-label="Back"
            onClick={goBack}
          >
            <ArrowLeft size={21} />
          </button>
          <div className="ls-field">
            <MyntraMark size={20} />
            <input
              className="ls-input"
              type="search"
              value={query}
              autoFocus
              placeholder="Search for brands and products"
              aria-label="Search for brands and products"
              data-testid="search-input"
              onChange={(event) => ask(event.target.value)}
            />
            {asked ? (
              <button
                type="button"
                className="ls-clear"
                aria-label="Clear search"
                onClick={() => ask("")}
              >
                <Cross size={16} />
              </button>
            ) : (
              <Search size={18} />
            )}
          </div>
        </div>
        {asked && results.length > 0 && (
          <SortBar sort={sort} onOpenSort={() => setSorting(true)} />
        )}
      </header>

      {!asked ? (
        <Suggestions onPick={ask} />
      ) : results.length === 0 ? (
        <NothingFound what={asked} />
      ) : (
        <>
          <p className="ls-count" data-testid="search-count">
            {results.length} {results.length === 1 ? "item" : "items"} for &ldquo;
            {asked}&rdquo;
          </p>
          <ProductGrid products={results} />
        </>
      )}

      {sorting && (
        <SortSheet sort={sort} onPick={setSort} onClose={() => setSorting(false)} />
      )}

      <BottomNav />
    </div>
  );
}

/**
 * The terms the home bar rotates through, offered as chips
 * (`reference-capture.md` §12) — plus the categories this catalogue actually
 * holds, so every chip on the screen returns something. A popular-search chip
 * that lands on "no results" is worse than no chip.
 */
const POPULAR = ["Jeans", "T-Shirts", "Shirts", "Sweatshirts", "Roadster", "HRX"];

function Suggestions({ onPick }: { onPick: (term: string) => void }) {
  const categories = SHOPPABLE.map((product) => product.category).filter(
    (value, index, all) => all.indexOf(value) === index,
  );
  return (
    <div className="ls-suggest">
      <h2 className="ls-suggest-title">Popular Searches</h2>
      <div className="ls-suggest-chips">
        {POPULAR.map((term) => (
          <button
            key={term}
            type="button"
            className="ls-suggest-chip"
            data-testid={`search-suggest-${term}`}
            onClick={() => onPick(term)}
          >
            {term}
          </button>
        ))}
      </div>

      <h2 className="ls-suggest-title">Shop By Category</h2>
      <ul className="ls-suggest-list">
        {categories.map((id) => (
          <li key={id}>
            <Link href={`/c/${id}`} className="ls-suggest-row">
              <Search size={16} />
              {categoryLabel(id)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Pure, so the eval can assert what a term returns without a browser. */
export function search(query: string): Product[] {
  const term = query.trim().toLowerCase();
  if (!term) return [];
  return SHOPPABLE.filter((product) =>
    [
      product.brand,
      listingName(product),
      categoryLabel(product.category),
      product.colourLabel,
    ]
      .join(" ")
      .toLowerCase()
      .includes(term),
  );
}
