import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/data/types";
import { listingName } from "@/lib/listing";
import { Star } from "./icons";

/**
 * The small product card used by the PDP's recirculation strips — Similar
 * Products and "Products you may like" (`reference-capture.md` §21).
 *
 * It is deliberately the *carousel* variant, not the wishlist one: the discount
 * renders **orange** here, and green only in the wishlist. That inconsistency is
 * the real app's and reproducing it is the point — correcting it would be the
 * defect (`reference-capture.md` §16). P4 builds the full grid card; this is the
 * subset the PDP actually shows.
 */
export function MiniCard({ product }: { product: Product }) {
  return (
    <Link href={`/p/${product.id}`} className="mini" data-testid="mini-card">
      <span className="mini-shot">
        <Image src={product.images[0]} alt="" width={132} height={176} sizes="132px" />
        <span className="mini-rating">
          {product.rating.value.toFixed(1)}
          <Star size={9} />
          <span className="mini-rating-rule" />
          {compactCount(product.rating.count)}
        </span>
      </span>
      <span className="mini-brand">{product.brand}</span>
      <span className="mini-name">{listingName(product)}</span>
      <span className="mini-price">
        <b>₹{product.price}</b>
        <s>₹{product.mrp}</s>
        <em>({product.discountPct}% OFF)</em>
      </span>
    </Link>
  );
}

/** Myntra abbreviates rating counts on cards: 1523 → 1.5k. */
export function compactCount(count: number): string {
  if (count < 1000) return String(count);
  return `${(count / 1000).toFixed(1).replace(/\.0$/, "")}k`;
}
