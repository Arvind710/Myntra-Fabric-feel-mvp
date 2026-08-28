"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AudienceTabs, TopBar } from "@/components/shell/TopBar";
import { BottomNav } from "@/components/shell/BottomNav";
import { GridCard, OverlayCard } from "@/components/shell/ProductCard";
import { useStore } from "@/lib/store/AppStore";
import { getProduct, isShoppable, SHOPPABLE } from "@/data/products";
import { ELIGIBLE_STATUSES } from "@/data/types";
import { DEFAULT_PROFILE_ID } from "@/data/user";
import { categoryLabel } from "@/lib/categories";
import { feedOrder } from "@/lib/feed";
import type { Product } from "@/data/types";
import {
  ChevronDown,
  ChevronRight,
  Hanger,
  House,
  Shoe,
  Sort,
  Sparkle,
  Tag,
  Watch,
} from "@/components/pdp/icons";

/**
 * Home — the modules that carry the app's character, in the captured order
 * (`reference-capture.md` §13, `implementationplan.md` §7).
 *
 * The real feed has twenty-four modules and most of them are advertising. This
 * builds the eight that make the screen recognisable as Myntra rather than as
 * a shopping app, and stops: category circles · banner carousel · Continue
 * Browsing These Brands · Myntra Recommends with its `Buy It Again` chip · Shop
 * By Category · quick-action tiles · sticky filter bar · infinite grid.
 *
 * **Home terminates in a listing** (§13, note 23–24). The filter bar sticks and
 * an endless two-column grid follows, so there is no hard boundary between
 * "home" and "listing" in this app — which is why one grid card serves both and
 * why the sticky bar is here rather than on a listing route.
 *
 * ### What is tappable
 *
 * Every product goes to its PDP; the chips switch the row beneath them; the
 * dots move the carousel; the top bar's search, wishlist, profile and bag go to
 * their screens; **Shop By Category** goes to the listing, now that P5 has built
 * it. What is left as a **mark, not a control** is the category circles, the
 * quick-action tiles and the filter bar. `architectureplan.md` §5: *there is no
 * such thing as an inert-but-clickable control in this build*, and eval E4
 * crawls for one.
 *
 * The circles stay marks on purpose rather than for want of a screen. They read
 * `Fashion · Beauty · Home · Footwear · Accessories · Value` — storefronts, not
 * listing categories, and none of them maps onto a catalogue of fifteen
 * garments. Pointing `Footwear` at a grid of jeans would be worse than leaving
 * it undrawn. The wishlist's circles *are* filters, because there they are
 * garment categories and the capture shows them filtering.
 */
export function Home() {
  return (
    <div className="home" data-testid="home">
      <TopBar />
      <AudienceTabs />
      <CategoryCircles />
      <Banners />
      <ContinueBrowsing />
      <MyntraRecommends />
      <ShopByCategory />
      <QuickActions />
      <FilterBar />
      <InfiniteGrid />
      <BottomNav />
    </div>
  );
}

/* ── 1 · category circles ────────────────────────────────────────────── */

const CIRCLES = [
  { label: "Fashion", Glyph: Hanger },
  { label: "Beauty", Glyph: Sparkle },
  { label: "Home", Glyph: House },
  { label: "Footwear", Glyph: Shoe },
  { label: "Accessories", Glyph: Watch },
  { label: "Value", Glyph: Tag },
] as const;

function CategoryCircles() {
  return (
    <section className="circles" data-testid="category-circles">
      {CIRCLES.map(({ label, Glyph }) => (
        <span className="circle" key={label}>
          <span className="circle-disc">
            <Glyph size={22} />
          </span>
          <span className="circle-label">{label}</span>
        </span>
      ))}
    </section>
  );
}

/* ── 2 · banner carousel ─────────────────────────────────────────────── */

/**
 * We hold Myntra's product photography and none of its marketing creative, so
 * each banner is a real garment under a typographic overlay rather than an
 * invented brand campaign. The numbers on them are the catalogue's own
 * discounts, so a banner cannot contradict the card it links to.
 */
const BANNERS = [
  { productId: "jeans-roadster-slim", kicker: "AUTUMN WINTER'26", line: "Refresh Your Wardrobe" },
  { productId: "tshirt-hrx-oversized", kicker: "THE TEE EDIT", line: "Everyday Essentials" },
  { productId: "hoodie-puma", kicker: "LAYER UP", line: "Sweats & Hoodies" },
  { productId: "shirt-arrow-textured", kicker: "OFFICE READY", line: "Shirts That Work" },
] as const;

function Banners() {
  const [slide, setSlide] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  return (
    <section className="banners" data-testid="banners">
      <div
        className="banner-track"
        ref={track}
        onScroll={(event) => {
          const el = event.currentTarget;
          setSlide(Math.round(el.scrollLeft / el.clientWidth));
        }}
      >
        {BANNERS.map((banner) => {
          const product = getProduct(banner.productId)!;
          return (
            <Link
              href={`/p/${product.id}`}
              className="banner"
              key={banner.productId}
            >
              <Image
                src={product.images[0]}
                alt=""
                width={390}
                height={260}
                sizes="390px"
              />
              <span className="banner-veil" aria-hidden="true" />
              <span className="banner-text">
                <span className="banner-kicker">{banner.kicker}</span>
                <span className="banner-line">{banner.line}</span>
                <span className="banner-cta">
                  Shop Now <ChevronRight size={13} />
                </span>
              </span>
            </Link>
          );
        })}
      </div>
      <div className="banner-dots">
        {BANNERS.map((banner, index) => (
          <button
            key={banner.productId}
            type="button"
            className="banner-dot"
            data-on={index === slide}
            aria-label={`Banner ${index + 1}`}
            onClick={() => {
              const el = track.current;
              if (el) el.scrollTo({ left: index * el.clientWidth, behavior: "smooth" });
            }}
          />
        ))}
      </div>
    </section>
  );
}

/* ── 4 · Continue Browsing These Brands ──────────────────────────────── */

function ContinueBrowsing() {
  // The first product rail on the screen, so it is the one that decides what
  // somebody handed the artefact taps first (`lib/feed.ts`).
  const { orders } = useStore();
  const brands = feedOrder(orders, DEFAULT_PROFILE_ID).slice(0, 6);
  return (
    <section className="module" data-testid="continue-browsing">
      <h2 className="module-title">Continue Browsing These Brands</h2>
      <div className="rail">
        {brands.map((product) => (
          <Link href={`/p/${product.id}`} className="brandcard" key={product.id}>
            <Image src={product.images[0]} alt="" width={124} height={124} sizes="124px" />
            <span className="brandcard-brand">{product.brand}</span>
            <span className="brandcard-category">
              {categoryLabel(product.category)}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ── 16 · Myntra Recommends ──────────────────────────────────────────── */

const CHIPS = ["Buy It Again", "Styles You've Viewed", "Similar Styles"] as const;
type Chip = (typeof CHIPS)[number];

/**
 * `Buy It Again` is read off the wardrobe, not authored — and off the *live*
 * wardrobe, so a garment bought during the demo appears here on the way back to
 * home. Purchase-history-driven merchandising is established precedent in this
 * app (§13), which is worth knowing when someone in the room asks whether
 * comparing against past orders is a new idea.
 */
function MyntraRecommends() {
  const { orders } = useStore();
  /*
   * **`Styles You've Viewed` is the landing chip, not `Buy It Again`.**
   *
   * `Buy It Again` keeps its place first in the row, because it is Myntra's own
   * first chip and it is the precedent worth pointing at when somebody asks
   * whether comparing against past orders is a new idea. But every garment in
   * it is, by definition, one the shopper already owns — so landing on it puts
   * a row of `You already own this` directly under a heading that says
   * *Recommends*. It is one tap away and still says what it always said.
   */
  const [chip, setChip] = useState<Chip>("Styles You've Viewed");

  const rows = useMemo<Record<Chip, Product[]>>(() => {
    const bought = orders
      .filter(
        (order) =>
          order.purchasedFor === DEFAULT_PROFILE_ID &&
          ELIGIBLE_STATUSES.has(order.status),
      )
      .map((order) => getProduct(order.productId))
      // The history remembers the beard trimmer; the storefront does not sell
      // it. You cannot buy again what has no page (`data/products.ts`).
      .filter((product): product is Product => Boolean(product) && isShoppable(product!));
    const seen = new Set<string>();
    const again = bought.filter((product) =>
      seen.has(product.id) ? false : (seen.add(product.id), true),
    );
    const ranked = feedOrder(orders, DEFAULT_PROFILE_ID);
    return {
      "Buy It Again": again,
      "Styles You've Viewed": ranked.slice(0, 6),
      "Similar Styles": ranked.slice(6, 12),
    };
  }, [orders]);

  return (
    <section className="module" data-testid="myntra-recommends">
      <h2 className="module-title">Myntra Recommends</h2>
      <div className="chips">
        {CHIPS.map((label) => (
          <button
            key={label}
            type="button"
            className="chip"
            data-on={label === chip}
            onClick={() => setChip(label)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="rail">
        {rows[chip].map((product) => (
          <OverlayCard
            product={product}
            key={product.id}
            note="Bought by 1k+ In Last Month"
          />
        ))}
      </div>
    </section>
  );
}

/* ── 21 · Shop By Category ───────────────────────────────────────────── */

function ShopByCategory() {
  const tiles = SHOPPABLE.filter(
    (product, index, all) =>
      all.findIndex((other) => other.category === product.category) === index,
  );
  return (
    <section className="module" data-testid="shop-by-category">
      <h2 className="module-title">Shop By Category</h2>
      <div className="cats">
        {tiles.map((product) => (
          <Link
            href={`/c/${product.category}`}
            className="cat"
            key={product.category}
          >
            <Image src={product.images[0]} alt="" width={110} height={132} sizes="110px" />
            <span className="cat-label">{categoryLabel(product.category)}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ── 22 · quick-action tiles ─────────────────────────────────────────── */

const QUICK = [
  "FOR YOU",
  "MIN 60% OFF",
  "WHAT'S NEW",
  "DEAL OF THE DAY",
  "EXPRESS DELIVERY",
] as const;

function QuickActions() {
  return (
    <section className="quick" data-testid="quick-actions">
      {QUICK.map((label) => (
        <span className="quick-tile" key={label}>
          {label}
        </span>
      ))}
    </section>
  );
}

/* ── 23 · the sticky filter bar ──────────────────────────────────────── */

function FilterBar() {
  return (
    <div className="filterbar" data-testid="filter-bar">
      <span className="filter">
        Gender <ChevronDown size={13} />
      </span>
      <span className="filter">
        Categories <ChevronDown size={13} />
      </span>
      <span className="filter">
        <Sort size={13} /> Sort
      </span>
      <span className="filter">Under ₹199</span>
    </div>
  );
}

/* ── 24 · the infinite grid ──────────────────────────────────────────── */

/**
 * Endless, as the real one is — but rotated rather than repeated. Page *n*
 * starts the catalogue at offset *n*, so the second screenful is not the first
 * screenful again, which is the tell that gives a mock away on the one screen
 * an executive scrolls without thinking.
 *
 * The cap exists because fifteen products cannot be endless honestly; four
 * pages is sixty cards, well past anyone's patience in a demo.
 */
const MAX_PAGES = 4;

function InfiniteGrid() {
  const { orders } = useStore();
  const [pages, setPages] = useState(1);
  const sentinel = useRef<HTMLDivElement>(null);
  // The screen people scroll without thinking, so it is ranked like the rails
  // above it — and the rotation still runs over the ranked list, not the raw
  // catalogue, or page two would undo page one.
  const ranked = useMemo(() => feedOrder(orders, DEFAULT_PROFILE_ID), [orders]);

  useEffect(() => {
    const target = sentinel.current;
    if (!target || pages >= MAX_PAGES) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setPages((count) => Math.min(count + 1, MAX_PAGES));
      }
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [pages]);

  return (
    <>
      <section className="grid-feed" data-testid="grid-feed">
        {Array.from({ length: pages }, (_, page) =>
          ranked.slice(page).concat(ranked.slice(0, page)).map((product) => (
            <GridCard product={product} key={`${page}-${product.id}`} />
          )),
        )}
      </section>
      <div ref={sentinel} className="grid-sentinel" aria-hidden="true" />
    </>
  );
}
