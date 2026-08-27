import { WishlistScreen } from "@/components/wishlist/WishlistScreen";
import "@/components/shell/shell.css";
import "@/components/checkout/checkout.css";
import "@/components/wishlist/wishlist.css";

/**
 * `/wishlist` — reached from the top bar's heart, never from the tab bar.
 * Wishlist and Profile are header icons in this app, not tabs
 * (`reference-capture.md` §11).
 *
 * `checkout.css` comes along for `.empty` and `.flow-tabbed`: the empty state
 * and the lift that keeps content clear of the sticky tab bar are the same two
 * rules the bag already needed, and a second copy of either is a second thing
 * to keep in step.
 */
export default function WishlistPage() {
  return <WishlistScreen />;
}
