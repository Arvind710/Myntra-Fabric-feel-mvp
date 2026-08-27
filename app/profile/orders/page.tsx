import { OrdersScreen } from "@/components/profile/OrdersScreen";
import "@/components/shell/shell.css";
import "@/components/home/home.css";
import "@/components/profile/profile.css";

/**
 * `/profile/orders` — the wardrobe, made visible (`architectureplan.md` §5).
 *
 * `home.css` comes along for `.module` and `.rail`: the *"Frequently bought by
 * shoppers like you"* carousel on this screen is the home feed's carousel, and
 * a second copy of that rule would be a second thing to keep in step.
 */
export default function OrdersPage() {
  return <OrdersScreen />;
}
