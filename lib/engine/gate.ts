/**
 * Stage 5 — the render gate.
 *
 * Four conditions (`architectureplan.md` §7.5). All of them, or the block does
 * not render its verdict. **Abstention is absence**: the gate is a first-class
 * part of the engine rather than an error path, which is why no empty state
 * exists to design (`architectureplan.md` P4).
 *
 * Failing the gate is indistinguishable from restraint, because it *is*
 * restraint (`edgecase.md` §9).
 */

import type { AxisId } from "@/data/types";
import { atLeastMedium } from "./eligibility";
import type { AnchorCandidate, Claim, GateCondition } from "./types";
import type { VerdictShape } from "./verdict";

const SHAPES: VerdictShape[] = ["contrast", "similar", "caution", "colour-only"];

export interface GateOutcome {
  pass: boolean;
  conditions: GateCondition[];
  /** The first failure, in the words the debug overlay prints. */
  reason: string;
}

export function gate(
  anchor: AnchorCandidate | null,
  usable: AxisId[],
  shape: VerdictShape | null,
  claims: Claim[],
): GateOutcome {
  const conditions: GateCondition[] = [
    {
      name: "an anchor exists",
      pass: anchor !== null,
      detail: anchor ? anchor.label : "no eligible garment",
    },
    {
      name: "≥2 axes at medium confidence or better",
      pass: usable.length >= 2,
      detail: usable.length ? `${usable.length}: ${usable.join(", ")}` : "none",
    },
    {
      name: "the verdict resolves to a known shape",
      pass: shape !== null && SHAPES.includes(shape),
      detail: shape ?? "unresolved",
    },
    {
      name: "no claim below medium confidence",
      // Vacuously true for VERDICT_SIMILAR, which makes no claims at all — and
      // that is correct: saying two garments feel alike commits to nothing that
      // a low-confidence axis could undermine.
      pass: claims.every((claim) => atLeastMedium(claim.confidence)),
      detail: claims.length
        ? claims.map((claim) => `${claim.source} ${claim.confidence}`).join(", ")
        : "no claims",
    },
  ];

  const failed = conditions.find((condition) => !condition.pass);
  return {
    pass: !failed,
    conditions,
    reason: failed ? `gate: ${failed.name} — ${failed.detail}` : "gate: all four conditions hold",
  };
}
