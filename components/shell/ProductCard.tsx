"use client";

import Image from "next/image";
import Link from "next/link";
import { useStore } from "@/lib/store/AppStore";
import { compactCount } from "@/components/pdp/MiniCard";
import { listingName } from "@/lib/listing";
import { DEFAULT_PROFILE_ID } from "@/data/user";
import type { Product } from "@/data/types";
import { Bag, Check, Heart, Star } from "@/components/pdp/icons";

/**
 * The product card, **both variants** (`reference-capture.md` §14).
 *
 * `grid` is the card in the home grid and every listing. `overlay` is the card
 * in carousels — full-bleed image, dark gradient, everything set on top of the
 * photograph. They share a data shape and share nothing else, which is why they
 * are one file with two exports rather than one component with a flag.
 *
 * **The discount is orange in both** and green only in the wishlist
 * (`reference-capture.md` §16). That inconsistency is the real app's;
 * reproducing it is the point, and correcting it would be the defect. The two
 * values are separate tokens so neither can drift into the other.
 */

/** The size an `Add` on a card buys, when the shopper never opened the PDP. */
function firstAvailableSize(product: Product): string | undefined {
  return product.sizes.find((size) => size.available)?.label;
}

export function GridCard({ product }: { product: Product }) {
  const { inBag, isWishlisted, addToBag, toggleWishlist } = useStore();
  const added = inBag(product.id);
  const saved = isWishlisted(product.id);
  const size = firstAvailableSize(product);

  /*
   * Two ribbons were observed: `In your cart` and `In your wishlist`
   * (§14). Both are live here rather than decorative — the bag ribbon appears
   * the moment the loop puts something in the bag, which is what makes the
   * grid feel like the app rather than like a screenshot of it.
   */
  const ribbon = added ? "In your cart" : saved ? "In your wishlist" : null;

  return (
    <div className="card" data-testid="grid-card">
      <Link href={`/p/${product.id}`} className="card-shot" aria-label={product.name}>
        <Image
          src={product.images[0]}
          alt=""
          width={187}
          height={249}
          sizes="(max-width: 640px) 50vw, 187px"
        />
        {ribbon && <span className="card-ribbon">{ribbon}</span>}
      </Link>

      <button
        type="button"
        className="card-heart"
        data-on={saved}
        aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
        aria-pressed={saved}
        onClick={() => toggleWishlist(product.id)}
      >
        <Heart size={18} filled={saved} />
      </button>

      <div className="card-overlay-row">
        <span className="card-rating">
          {product.rating.value.toFixed(1)}
          <Star size={10} />
          <span className="card-rating-rule" />
          {compactCount(product.rating.count)}
        </span>
        {size && (
          <button
            type="button"
            className="card-add"
            data-on={added}
            data-testid={`card-add-${product.id}`}
            onClick={() =>
              addToBag({
                productId: product.id,
                size,
                qty: 1,
                profileId: DEFAULT_PROFILE_ID,
              })
            }
            disabled={added}
          >
            {added ? <Check size={14} /> : <Bag size={14} />}
            {added ? "Added" : "Add"}
          </button>
        )}
      </div>

      <Link href={`/p/${product.id}`} className="card-body">
        <span className="card-brand">{product.brand}</span>
        <span className="card-name">{listingName(product)}</span>
        <span className="card-price">
          <b>₹{product.price.toLocaleString("en-IN")}</b>
          <s>₹{product.mrp.toLocaleString("en-IN")}</s>
          <em>{product.discountPct}% OFF</em>
        </span>
      </Link>
    </div>
  );
}

/**
 * The carousel card. Everything sits on the photograph under a dark gradient,
 * so the brand is white and the category grey — the only place in this artefact
 * where type is set on an image.
 */
export function OverlayCard({
  product,
  note,
}: {
  product: Product;
  /** The line Myntra Recommends prints under the price — *"Bought by 1k+…"*. */
  note?: string;
}) {
  const { isWishlisted, toggleWishlist } = useStore();
  const saved = isWishlisted(product.id);

  return (
    <div className="ocard" data-testid="overlay-card">
      <Link href={`/p/${product.id}`} className="ocard-shot" aria-label={product.name}>
        <Image
          src={product.images[0]}
          alt=""
          width={160}
          height={213}
          sizes="160px"
        />
        <span className="ocard-veil" aria-hidden="true" />
        <span className="ocard-rating">
          {product.rating.value.toFixed(1)}
          <Star size={9} />
          <span className="card-rating-rule" />
          {compactCount(product.rating.count)}
        </span>
        <span className="ocard-text">
          <span className="ocard-brand">{product.brand}</span>
          <span className="ocard-name">{listingName(product)}</span>
          <span className="ocard-price">
            <s>₹{product.mrp.toLocaleString("en-IN")}</s>
            <b>₹{product.price.toLocaleString("en-IN")}</b>
            <em>({product.discountPct}% OFF)</em>
          </span>
        </span>
      </Link>
      <button
        type="button"
        className="ocard-heart"
        data-on={saved}
        aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
        aria-pressed={saved}
        onClick={() => toggleWishlist(product.id)}
      >
        <Heart size={17} filled={saved} />
      </button>
      {note && <p className="ocard-note">{note}</p>}
    </div>
  );
}
