/**
 * Writes the L2 sweep report (`evals.md` §5.1).
 *
 *   npm run sweep
 *
 * The report is committed, because it is the artefact the review happens
 * against — and because a diff on it is the fastest way to see what a threshold
 * change did to every sentence in the catalogue at once.
 */

import { writeFileSync } from "node:fs";
import path from "node:path";
import { formatSweep, runSweep, sweepPasses } from "../lib/sweep";

const rows = runSweep();
const report = formatSweep(rows);
const out = path.resolve(import.meta.dirname, "../evals/sweep.md");

writeFileSync(out, `${report}\n`, "utf8");
console.log(`${rows.length} cells → ${path.relative(process.cwd(), out)}`);

if (!sweepPasses(rows)) {
  console.error("Sweep failed: a content rule or a coverage requirement is unmet.");
  process.exit(1);
}
