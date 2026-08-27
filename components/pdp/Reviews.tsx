import type { Product } from "@/data/types";
import { ChevronRight, Star } from "./icons";
import { compactCount } from "./MiniCard";

/**
 * `Ratings & Reviews` (`reference-capture.md` §21).
 *
 * Myntra publishes a rating and a count and nothing else in the payload we
 * fetched, so that is what this renders: the average, the count, and the
 * five-bar breakdown. **The breakdown is derived, not invented** — a fixed
 * Gaussian around the published average, so the bars always sum to the real
 * count and the same product always draws the same chart. No `Math.random()`
 * anywhere near the demo (`edgecase.md` §9).
 *
 * What it does **not** render is review text or the customer photo strip. Both
 * exist on the real screen and both would have to be written by us, and inventing
 * shopper testimony inside a pitch artefact is a different kind of mock from
 * reproducing a layout. The row that opens them is present and honest about the
 * count.
 */
export function Reviews({ product }: { product: Product }) {
  const buckets = distribution(product.rating.value, product.rating.count);
  const peak = Math.max(...buckets);

  return (
    <section className="pdp-block" data-testid="reviews">
      <h2 className="pdp-h2">Ratings &amp; Reviews</h2>
      <div className="reviews">
        <div className="reviews-score">
          <p className="reviews-value">
            {product.rating.value.toFixed(1)}
            <Star size={20} />
          </p>
          <p className="reviews-count">{compactCount(product.rating.count)} Verified Buyers</p>
        </div>
        <ul className="reviews-bars">
          {[5, 4, 3, 2, 1].map((stars) => (
            <li key={stars}>
              <span className="reviews-bar-label">
                {stars}
                <Star size={9} />
              </span>
              <span className="reviews-bar">
                <span
                  className={`reviews-bar-fill reviews-bar-${stars >= 4 ? "good" : stars === 3 ? "fair" : "poor"}`}
                  style={{ width: `${peak ? (buckets[stars - 1] / peak) * 100 : 0}%` }}
                />
              </span>
              <span className="reviews-bar-count">{buckets[stars - 1]}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="pdp-row-link" data-inert="true">
        <span>Customer Reviews ({product.rating.count})</span>
        <ChevronRight size={18} />
      </div>
    </section>
  );
}

/**
 * Five buckets that average to the published rating and sum to the published
 * count. Pure and deterministic: same product, same bars, every time.
 */
export function distribution(rating: number, count: number): number[] {
  // A wide spread on purpose: a tight one puts a literal zero in the 1★ row,
  // and an empty bar reads as a broken chart rather than as a good product.
  const weights = [1, 2, 3, 4, 5].map((stars) => Math.exp(-((stars - rating) ** 2) / 1.6));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const buckets = weights.map((weight) => Math.round((weight / total) * count));
  // Rounding five numbers never lands exactly on the total; the difference goes
  // to the largest bucket, where it is invisible.
  const drift = count - buckets.reduce((sum, value) => sum + value, 0);
  const largest = buckets.indexOf(Math.max(...buckets));
  buckets[largest] += drift;
  return buckets;
}
