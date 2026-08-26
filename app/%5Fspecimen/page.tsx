import type { Metadata } from "next";
import { SpecimenClient } from "./SpecimenClient";
import "./specimen.css";

/**
 * `/_specimen` — the P0 proof surface (`implementationplan.md` §3).
 *
 * The folder is `%5Fspecimen` because App Router treats a literal `_` prefix
 * as a private folder and would not route it at all; `%5F` is Next's own escape
 * for a route segment that has to start with an underscore.
 *
 * Nothing links here; it is reachable only by typing the path, and it is
 * deleted at P7 along with this directory. It exists so E0's token conformance
 * check has something concrete to run against.
 */
export const metadata: Metadata = {
  title: "Token specimen",
  robots: { index: false, follow: false },
};

export default function SpecimenPage() {
  return <SpecimenClient />;
}
