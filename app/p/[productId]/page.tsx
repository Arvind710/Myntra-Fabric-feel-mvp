import { notFound } from "next/navigation";
import { Pdp } from "@/components/pdp/Pdp";
import { getProduct, isShoppable } from "@/data/products";
import { DEFAULT_PROFILE_ID, getProfile } from "@/data/user";
import "@/components/feature/debug-overlay.css";
import "@/components/pdp/sheet.css";
import "@/components/feature/feels-like.css";
import "./pdp.css";

/**
 * `/p/[productId]` — the PDP (`implementationplan.md` §6).
 *
 * The route itself does almost nothing, and that is the shape it should keep:
 * resolve the garment, read the three query flags, hand off. Everything visible
 * is in `components/pdp`, laid out as the widget list `reference-capture.md` §21
 * captured.
 *
 * Three flags, none of them reachable by tapping (`architectureplan.md` §14):
 *
 * | flag | what it does |
 * |---|---|
 * | `?profile=` | opens on another member of the household, so the attribution filter can be demonstrated from a link rather than from a tap |
 * | `?anchor=` | forces a wardrobe garment as the comparison, by order id |
 * | `?debug=1` | mounts the engine overlay |
 * | `?error=1` | throws inside the feature, so `evals.md` §7.2 can assert that what is left is a clean PDP |
 *
 * The first two are only *initial* values. Once the page is interactive the
 * switcher inside Tier 2 owns them, because the sentence has to change with the
 * sheet still open (`edgecase.md` §5).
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
  /*
   * Non-apparel has no product page. The beard trimmer exists so the order
   * history can prove the engine cannot see it (`data/products.ts`, SHOPPABLE);
   * giving it a PDP would put `Select Size · Onesize` and a size recommendation
   * on a beard trimmer, which is a screen this artefact has no reason to draw.
   * Nothing links here, so this is a backstop rather than a route anyone meets.
   */
  if (!product || !isShoppable(product)) notFound();

  const asked = single(query.profile) ?? DEFAULT_PROFILE_ID;
  const profileId = getProfile(asked) ? asked : DEFAULT_PROFILE_ID;

  return (
    <Pdp
      product={product}
      profileId={profileId}
      anchorOverride={single(query.anchor)}
      debug={single(query.debug) === "1"}
      forceError={single(query.error) === "1"}
    />
  );
}

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
