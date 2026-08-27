import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { DebugOverlay } from "@/components/feature/DebugOverlay";
import { evaluate } from "@/lib/engine";
import { ORDERS } from "@/data/orders";
import { getProduct } from "@/data/products";
import { DEFAULT_PROFILE_ID, getProfile } from "@/data/user";
import "@/components/feature/debug-overlay.css";
import "./pdp-stub.css";

/**
 * The PDP — **a stub**. P3 builds the real one (`implementationplan.md` §6):
 * the widget list in the captured order, Tier 1 in the size-recommendation slot,
 * Tier 2 as a bottom sheet. None of that is here.
 *
 * What is here is the host the engine needs in order to be *inspectable* now.
 * `evals.md` §8 is explicit that the overlay is built before the engine is
 * finished rather than after, and an overlay needs a page to sit on. So this
 * route renders the garment plainly, prints the engine's sentence with no
 * styling that could be mistaken for the feature, and mounts `?debug=1`.
 *
 * The deliberately plain treatment is the point: the sentence below is the
 * engine's output, not the feature's design. Judging it as design is what P3 is
 * for.
 */
export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ productId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { productId } = await params;
  const query = await searchParams;
  const product = getProduct(productId);
  if (!product) notFound();

  const profileId = single(query.profile) ?? DEFAULT_PROFILE_ID;
  const profile = getProfile(profileId) ? profileId : DEFAULT_PROFILE_ID;
  const anchorOverride = single(query.anchor);
  const debug = single(query.debug) === "1";

  const result = evaluate({
    viewed: product,
    orders: ORDERS,
    profileId: profile,
    anchorOverride,
  });

  return (
    <main className="stub">
      <Link href="/" className="stub-back">
        ← Catalogue
      </Link>

      <div className="stub-image">
        <Image
          src={product.images[0]}
          alt=""
          width={390}
          height={520}
          priority
          sizes="390px"
        />
      </div>

      <p className="stub-brand">{product.brand}</p>
      <h1 className="stub-name">{product.name}</h1>
      <p className="stub-price">
        ₹{product.price}
        <span className="stub-mrp">₹{product.mrp}</span>
        <span className="stub-off">({product.discountPct}% OFF)</span>
      </p>

      {/* The engine's output, unstyled on purpose — P3 gives it Tier 1's card. */}
      <section className="stub-engine">
        <p className="stub-engine-label">
          engine · {result.state}
          {debug ? "" : " · append ?debug=1 to inspect"}
        </p>
        {result.sentence ? (
          <p className="stub-engine-sentence" data-testid="engine-sentence">
            {result.sentence}
          </p>
        ) : (
          <p className="stub-engine-silent">
            Nothing renders here. Silence is a valid output, and on this garment it
            is the correct one.
          </p>
        )}
      </section>

      <dl className="stub-facts">
        <dt>Composition</dt>
        <dd>{product.fabric.composition || "not published by Myntra"}</dd>
        <dt>Colour</dt>
        <dd>{product.colourLabel}</dd>
        <dt>Style</dt>
        <dd>{product.styleId}</dd>
      </dl>

      {debug && (
        <DebugOverlay
          result={result}
          product={product}
          profileId={profile}
          anchorOverride={anchorOverride}
        />
      )}
    </main>
  );
}

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
