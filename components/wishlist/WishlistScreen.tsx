"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BottomNav } from "@/components/shell/BottomNav";
import { WishlistLine } from "@/components/feature/WishlistLine";
import { useStore } from "@/lib/store/AppStore";
import { getProduct, isOutOfStock } from "@/data/products";
import { listingName } from "@/lib/listing";
import { compactCount } from "@/components/pdp/MiniCard";
import { DELIVERY_DATE } from "@/lib/dates";
import { DEFAULT_PROFILE_ID, SHIPPING_ADDRESS } from "@/data/user";
import { CATEGORY_LABEL, CATEGORY_GLYPH } from "@/lib/categories";
import type { CategoryId, Product } from "@/data/types";
import {
  ArrowLeft,
  Bag,
  Bolt,
  Coin,
  Pencil,
  Pin,
  Share,
  Star,
  Trash,
} from "@/components/pdp/icons";

/**
 * `/wishlist` (`reference-capture.md` §15, `implementationplan.md` §8).
 *
 * The wishlist is where an unresolved decision goes to wait
 * (`problemstatement.md` §3), which makes it the second most important screen
 * in this artefact after the PDP: it is the screen the assignment is named
 * after. Everything on it is Myntra's — the header count, the lavender address
 * pill, the `Collections` and `Out of Stock` buttons, the category circles, the
 * cashback strip, the two-column grid and the three-icon action row — and one
 * band inside the card is ours.
 *
 * **The discount is green here and orange everywhere else**
 * (`reference-capture.md` §16). That is the real app's inconsistency and
 * reproducing it is the point; the two values are separate tokens in
 * `tokens.css` so neither can drift into the other.
 *
 * ### Who the comparison is for
 *
 * The wishlist is the account holder's, so the line reads against
 * `DEFAULT_PROFILE_ID` and there is no switcher on this screen. Myntra's own
 * wishlist carries no profile control either — attribution is a property of an
 * *order*, not of a saved item, which is the distinction `reference-capture.md`
 * §18 draws. The switchers live where a claim is being made: on the PDP.
 */
export function WishlistScreen() {
  const { wishlist, toggleWishlist, addToBag, inBag } = useStore();
  const router = useRouter();
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [oosOnly, setOosOnly] = useState(false);

  const saved = wishlist
    .map((id) => getProduct(id))
    .filter((product): product is Product => Boolean(product));

  const categories = saved
    .map((product) => product.category)
    .filter((value, index, all) => all.indexOf(value) === index);

  const shown = saved.filter(
    (product) =>
      (!category || product.category === category) &&
      (!oosOnly || isOutOfStock(product)),
  );

  return (
    <div className="wl" data-testid="wishlist">
      <header className="wl-head">
        <button
          type="button"
          className="wl-back"
          aria-label="Back"
          onClick={() => router.back()}
        >
          <ArrowLeft size={21} />
        </button>
        <span className="wl-title">
          <b>Wishlist</b>
          <i data-testid="wishlist-count">
            {saved.length} {saved.length === 1 ? "item" : "items"}
          </i>
        </span>
        {/* Bulk edit has no screen, so it is a mark (`architectureplan.md` §5). */}
        <span className="wl-head-icon">
          <Pencil size={20} />
        </span>
        <Link href="/bag" className="wl-head-icon" aria-label="Bag">
          <Bag size={21} />
        </Link>
      </header>

      <div className="wl-address">
        <Pin size={15} />
        <span>
          Deliver to <b>{SHIPPING_ADDRESS.name.split(" ")[0]}</b> -{" "}
          {SHIPPING_ADDRESS.line}
        </span>
      </div>

      <div className="wl-modes">
        {/* Collections is a screen this artefact does not build. */}
        <span className="wl-mode">Collections</span>
        <button
          type="button"
          className="wl-mode wl-mode-live"
          data-on={oosOnly}
          aria-pressed={oosOnly}
          data-testid="wishlist-oos-filter"
          onClick={() => setOosOnly((on) => !on)}
        >
          Out of Stock
        </button>
      </div>

      {/*
       * The category circles are filters here, not navigation — that is what
       * §15 captured them doing, and with a wishlist this size they are the one
       * control on the screen that changes what it shows. Drawn from the saved
       * garments themselves, so a circle can never filter to nothing.
       */}
      <section className="wl-circles" data-testid="wishlist-circles">
        <button
          type="button"
          className="wl-circle"
          data-on={category === null}
          onClick={() => setCategory(null)}
        >
          <span className="wl-circle-disc wl-circle-all">All</span>
          <span className="wl-circle-label">All</span>
        </button>
        {categories.map((id) => {
          const Glyph = CATEGORY_GLYPH[id];
          return (
            <button
              type="button"
              className="wl-circle"
              key={id}
              data-on={category === id}
              onClick={() => setCategory(category === id ? null : id)}
            >
              <span className="wl-circle-disc">
                <Glyph size={22} />
              </span>
              <span className="wl-circle-label">{CATEGORY_LABEL[id]}</span>
            </button>
          );
        })}
      </section>

      <div className="wl-cashback">
        <Coin size={20} />
        <span className="wl-cashback-text">
          <b>Get up to ₹200 MynCash</b>
          <i>on your next order above ₹999</i>
        </span>
        <span className="wl-cashback-dots" aria-hidden="true">
          <em data-on="true" />
          <em />
          <em />
        </span>
      </div>

      {shown.length === 0 ? (
        <div className="empty" data-testid="wishlist-empty">
          <p className="empty-title">Nothing saved here yet</p>
          <p className="empty-body">
            Tap the heart on anything you are still thinking about.
          </p>
          <Link href="/" className="empty-cta">
            Continue Shopping
          </Link>
        </div>
      ) : (
        <section className="wl-grid" data-testid="wishlist-grid">
          {shown.map((product) => (
            <WishlistCard
              product={product}
              key={product.id}
              inBag={inBag(product.id)}
              onRemove={() => toggleWishlist(product.id)}
              onAdd={(size) =>
                addToBag({
                  productId: product.id,
                  size,
                  qty: 1,
                  profileId: DEFAULT_PROFILE_ID,
                })
              }
              onMove={(size) => {
                addToBag({
                  productId: product.id,
                  size,
                  qty: 1,
                  profileId: DEFAULT_PROFILE_ID,
                });
                toggleWishlist(product.id);
              }}
            />
          ))}
        </section>
      )}

      <BottomNav />
    </div>
  );
}

/**
 * The card, both states (`reference-capture.md` §15).
 *
 * In stock: rating pill bottom-left of the shot, `Add` bottom-right, brand,
 * name, the price row with its **green** discount, our comparison line, the
 * delivery promise, then trash · move-to-bag · share.
 *
 * Out of stock: the image desaturates, a grey `OUT OF STOCK` band crosses it,
 * `Similar` replaces `Add`, the discount line goes, the trash icon turns red —
 * and the comparison line is suppressed (`edgecase.md` §8.2). Six changes from
 * one fact, which is why the fact is derived from the sizes rather than carried
 * as a flag beside them.
 */
function WishlistCard({
  product,
  inBag,
  onRemove,
  onAdd,
  onMove,
}: {
  product: Product;
  inBag: boolean;
  onRemove: () => void;
  /** `Add` — into the bag, still on the list. The grid card's behaviour. */
  onAdd: (size: string) => void;
  /** Move to bag — into the bag and off the list. Two different actions. */
  onMove: (size: string) => void;
}) {
  const gone = isOutOfStock(product);
  const size = product.sizes.find((option) => option.available)?.label;

  return (
    <article className="wl-card" data-testid="wishlist-card" data-gone={gone}>
      <div className="wl-shot-wrap">
        <Link href={`/p/${product.id}`} className="wl-shot" aria-label={product.name}>
          <Image
            src={product.images[0]}
            alt=""
            width={187}
            height={249}
            sizes="(max-width: 640px) 50vw, 187px"
          />
          {gone && <span className="wl-gone">OUT OF STOCK</span>}
          <span className="wl-rating">
            {product.rating.value.toFixed(1)}
            <Star size={10} />
            <span className="card-rating-rule" />
            {compactCount(product.rating.count)}
          </span>
        </Link>

        {gone ? (
          <Link
            href={`/c/${product.category}`}
            className="wl-add"
            data-testid="wl-similar"
          >
            Similar
          </Link>
        ) : (
          size && (
            <button
              type="button"
              className="wl-add"
              data-on={inBag}
              data-testid={`wl-add-${product.id}`}
              onClick={() => onAdd(size)}
              disabled={inBag}
            >
              {inBag ? "Added" : "Add"}
            </button>
          )
        )}
      </div>

      <Link href={`/p/${product.id}`} className="wl-body">
        <span className="wl-brand">{product.brand}</span>
        <span className="wl-name">{listingName(product)}</span>
        {/* Price, then discount, then struck MRP — the wishlist's own order,
            and its own colour (§15, §16). */}
        <span className="wl-price">
          <b>₹{product.price.toLocaleString("en-IN")}</b>
          {!gone && <em>{product.discountPct}% OFF</em>}
          <s>₹{product.mrp.toLocaleString("en-IN")}</s>
        </span>
      </Link>

      {/* ★ The one band on this card that is not Myntra's (§8.3). */}
      <WishlistLine product={product} profileId={DEFAULT_PROFILE_ID} />

      {!gone && (
        <p className="wl-eta">
          Delivery on {DELIVERY_DATE}{" "}
          <span className="wl-express">
            <Bolt size={10} />
            EXPRESS<sup>+</sup>
          </span>
        </p>
      )}

      <div className="wl-actions">
        <button
          type="button"
          className="wl-action"
          data-danger={gone}
          aria-label="Remove from wishlist"
          data-testid={`wl-remove-${product.id}`}
          onClick={onRemove}
        >
          <Trash size={17} />
        </button>
        {gone ? (
          <span className="wl-action wl-action-mark">
            <Bag size={17} />
          </span>
        ) : (
          size && (
            <button
              type="button"
              className="wl-action"
              aria-label="Move to bag"
              onClick={() => onMove(size)}
              disabled={inBag}
            >
              <Bag size={17} />
            </button>
          )
        )}
        {/* Sharing leaves the artefact, so it is a mark. */}
        <span className="wl-action wl-action-mark">
          <Share size={16} />
        </span>
      </div>
    </article>
  );
}
