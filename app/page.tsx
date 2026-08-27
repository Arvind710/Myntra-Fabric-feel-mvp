/**
 * Home — placeholder until P4 builds the feed (`implementationplan.md` §7).
 *
 * P0 ends deployed, so `/` has to render something. It renders the scaffold's
 * own status in Myntra's tokens rather than a splash, so anyone opening the
 * production URL this week can see what is and is not built yet.
 */
import Link from "next/link";
import { evaluate } from "@/lib/engine";
import { ORDERS } from "@/data/orders";
import { PRODUCTS } from "@/data/products";
import { DEFAULT_PROFILE_ID } from "@/data/user";
import "./scaffold.css";

const PHASES = [
  { id: "P0", label: "Scaffold and deployment pipeline", state: "done" },
  { id: "P1", label: "Data model and seed catalogue", state: "done" },
  { id: "P2", label: "The engine and the debug overlay", state: "done" },
  { id: "P3", label: "PDP · Tier 1 · Tier 2", state: "done" },
  { id: "P4", label: "The spine — home to checkout to orders", state: "building" },
  { id: "P5", label: "Breadth", state: "pending" },
  { id: "P6", label: "Hardening", state: "pending" },
  { id: "P7", label: "Rehearsal and release", state: "pending" },
] as const;

export default function HomePage() {
  return (
    <main className="scaffold">
      <p className="scaffold-kicker">Feels Like</p>
      <h1 className="scaffold-title">The PDP is live.</h1>
      <p className="scaffold-note">
        Every garment below opens a real product page — Myntra&rsquo;s widget list
        in its captured order, with one new widget in the size block. Tap
        <em> Why this feel?</em> for the explainer sheet. The rest of the app —
        home, bag, orders, wishlist — arrives at P4.
      </p>

      <h2 className="scaffold-subhead">The engine, garment by garment</h2>
      <p className="scaffold-note">
        Every product below is live. Nothing here links to the overlay — type
        <code>?debug=1</code> onto any of these URLs to see the anchor it chose,
        every axis with its delta and confidence, and the gate&rsquo;s reason.
      </p>
      <ul className="scaffold-catalogue">
        {PRODUCTS.map((product) => {
          const result = evaluate({
            viewed: product,
            orders: ORDERS,
            profileId: DEFAULT_PROFILE_ID,
          });
          return (
            <li className="scaffold-item" key={product.id}>
              <Link href={`/p/${product.id}`} className="scaffold-item-link">
                <span className="scaffold-item-name">
                  {product.brand} {product.colourLabel.toLowerCase()} {product.category}
                </span>
                <span className="scaffold-item-state" data-state={result.state}>
                  {result.state}
                </span>
              </Link>
              <span className="scaffold-item-sentence">
                {result.sentence ?? "— nothing renders —"}
              </span>
            </li>
          );
        })}
      </ul>
      <ol className="scaffold-phases">
        {PHASES.map((phase) => (
          <li className="scaffold-phase" key={phase.id} data-state={phase.state}>
            <span className="scaffold-phase-id">{phase.id}</span>
            <span className="scaffold-phase-label">{phase.label}</span>
          </li>
        ))}
      </ol>
    </main>
  );
}
