import Image from "next/image";
import Link from "next/link";
import { PRODUCTS } from "@/data/products";
import type { Product } from "@/data/types";
import { Bag, MyntraMark, Star } from "./icons";

/**
 * `Styling Ideas from Studio` (`reference-capture.md` §21, captured in IMG_0584).
 *
 * A swipeable strip of creator posts, each with an avatar, a name and a
 * follower/like count, then a `SHOP ALL` button and a row of the products in the
 * post.
 *
 * ### The one place this deliberately departs from the capture
 *
 * The real module is **creator UGC** — the captured frame shows a named private
 * individual with a follower count. We have no such photography and cannot make
 * any, and inventing plausible creators with plausible follower counts would be
 * fabricated social proof sitting inside a pitch artefact. That is a different
 * kind of mock from reproducing a layout, and it is the one line worth not
 * crossing on a screen shown to leadership.
 *
 * So the posts are attributed to **Myntra Studio itself** — a first-party
 * account, not a person — and titled by the look rather than by a name. The
 * imagery is Myntra's own catalogue photography, which is what the whole
 * artefact runs on. The layout, the strip, the avatar ring, the `SHOP ALL`
 * control and the product row are all faithful; only the identity is
 * institutional rather than personal.
 *
 * Like counts are derived from the product's own rating count so they are
 * deterministic — the artefact opens identically in three months
 * (`edgecase.md` §9).
 */
export function StudioStrip({ product }: { product: Product }) {
  const posts = postsFor(product);
  if (!posts.length) return null;

  return (
    <section className="pdp-block" data-testid="studio-strip">
      <h2 className="pdp-h2">Styling Ideas from Studio</h2>

      <div className="studio-strip">
        {posts.map((post) => (
          <article className="studio-post" key={post.item.id}>
            <Image src={post.item.images[0]} alt="" width={240} height={320} sizes="240px" />
            <div className="studio-by">
              <span className="studio-avatar" aria-hidden="true">
                <MyntraMark size={17} />
              </span>
              <span className="studio-who">
                <b>{post.title}</b>
                <i>Myntra Studio · {post.likes} likes</i>
              </span>
            </div>
          </article>
        ))}
      </div>

      <div className="studio-shop">
        <span className="studio-shop-all">
          <span className="studio-shop-ring">
            <Bag size={19} />
          </span>
          SHOP
          <br />
          ALL
        </span>
        <div className="studio-items">
          {posts.map((post) => (
            <Link
              href={`/p/${post.item.id}`}
              className="studio-item"
              key={post.item.id}
            >
              <Image src={post.item.images[0]} alt="" width={54} height={72} sizes="54px" />
              <span className="studio-item-copy">
                <b>{post.item.brand}</b>
                <span className="studio-item-price">
                  ₹{post.item.price.toLocaleString("en-IN")}{" "}
                  <s>₹{post.item.mrp.toLocaleString("en-IN")}</s>
                </span>
                <span className="studio-item-off">{post.item.discountPct}% OFF</span>
                <span className="studio-item-rating">
                  {post.item.rating.value.toFixed(1)} <Star size={10} />
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Look titles, not people. Editorial, which is what Studio partly is. */
const LOOK_TITLES = ["Everyday Indigo", "Weekend Layering", "Clean Monochrome"];

export function postsFor(product: Product) {
  return PRODUCTS.filter(
    (other) => other.garmentType !== "non-apparel" && other.id !== product.id,
  )
    .slice(0, LOOK_TITLES.length)
    .map((item, index) => ({
      item,
      title: LOOK_TITLES[index],
      // Deterministic, and small enough to read as one post rather than as a
      // claim about reach.
      likes: 40 + (item.rating.count % 160),
    }));
}
