import { SearchScreen } from "@/components/listing/SearchScreen";
import "@/components/shell/shell.css";
import "@/components/home/home.css";
import "@/components/checkout/checkout.css";
import "@/components/pdp/sheet.css";
import "@/components/listing/listing.css";

/**
 * `/search` — opened from the home bar's search field.
 *
 * **The term comes off the URL on the server**, not out of `useSearchParams()`
 * in the client. Both put `?q=` in the address bar; only this one still sends
 * the results in the HTML. Reading it in the client requires a Suspense
 * boundary in a prerendered route, which makes the whole screen arrive blank
 * and fill in after hydration — the eval crawl caught it as *"/search rendered
 * blank"*, and in the room it is a flash of nothing on a screen somebody just
 * asked for.
 */
export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  return <SearchScreen initialQuery={typeof q === "string" ? q : ""} />;
}
