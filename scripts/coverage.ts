/**
 * Prints the P1 coverage report and exits non-zero if any state is unreachable.
 *
 *   npm run coverage
 *
 * The same checks run inside eval E1 (tests/unit/data.test.ts). This entry point
 * exists so the report can be read as a document rather than as test output —
 * it is the artefact `implementationplan.md` §4 asks for.
 */

import { formatCoverage, runCoverage } from "../lib/coverage";

const checks = runCoverage();
console.log(formatCoverage(checks));

if (checks.some((c) => !c.pass)) process.exit(1);
