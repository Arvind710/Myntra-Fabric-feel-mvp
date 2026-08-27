import { notFound } from "next/navigation";
import { ListingScreen } from "@/components/listing/ListingScreen";
import { CATEGORY_LABEL } from "@/lib/categories";
import type { CategoryId } from "@/data/types";
import "@/components/shell/shell.css";
import "@/components/home/home.css";
import "@/components/pdp/sheet.css";
import "@/components/listing/listing.css";

/**
 * `/c/[slug]` — the category listing.
 *
 * The slug is the `CategoryId` itself rather than a separate vocabulary, so a
 * link that names a category cannot point at a listing that does not exist —
 * anything else 404s here rather than rendering an empty grid under a made-up
 * title.
 *
 * `home.css` is imported for `.grid-feed`: the listing grid *is* the home grid
 * (`architectureplan.md` §5), and reusing the rule is what guarantees a card
 * cannot look like one thing on the feed and another in a listing.
 */
export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!(slug in CATEGORY_LABEL)) notFound();
  return <ListingScreen category={slug as CategoryId} />;
}
