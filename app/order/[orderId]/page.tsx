import { OrderScreen } from "@/components/checkout/OrderScreen";
import "@/components/checkout/checkout.css";

/**
 * `/order/[orderId]` — confirmation.
 *
 * The order lives in the session store, not on a server, so the route resolves
 * for any id and the screen decides what it can show. Deep-linking one from a
 * previous session is therefore a message, never a 404 (`evals.md` §7.1: no
 * dead taps, and no dead links either).
 */
export default async function OrderPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  return <OrderScreen orderId={orderId} />;
}
