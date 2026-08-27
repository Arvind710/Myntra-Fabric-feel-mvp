import { BagScreen } from "@/components/checkout/BagScreen";
import "@/components/shell/shell.css";
import "@/components/checkout/checkout.css";

/** `/bag` — a tab, so it keeps the bottom bar (`reference-capture.md` §11). */
export default function BagPage() {
  return <BagScreen />;
}
