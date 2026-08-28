import { PaymentScreen } from "@/components/checkout/PaymentScreen";
import "@/components/checkout/checkout.css";

/**
 * `/checkout/payment` — where a purchase joins the wardrobe, by either route.
 *
 * **`?buy=now` says which basket is being paid for.** Two paths end here — the
 * bag flow and Buy Now (`reference-capture.md` §27) — and the difference cannot
 * be inferred from the store, because a Buy Now abandoned at `Review Order`
 * leaves its line in place while the shopper walks off to the bag. Reading it
 * from the URL means the screen is told rather than guessing, and a back button
 * lands on the same answer it left.
 *
 * It is read on the server rather than through `useSearchParams()`, which needs
 * a Suspense boundary in a prerendered route and makes the whole screen arrive
 * blank (see `app/search/page.tsx`).
 */
export default async function PaymentPage({
  searchParams,
}: {
  searchParams: Promise<{ buy?: string | string[] }>;
}) {
  const { buy } = await searchParams;
  return <PaymentScreen buyNow={buy === "now"} />;
}
