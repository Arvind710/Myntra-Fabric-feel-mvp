/**
 * The content rules, as code (`evals.md` §4.3).
 *
 * > *These are absolute. Any failure is a build failure.*
 *
 * They run in two places and that is deliberate: eval E2 asserts them over every
 * sentence the catalogue can produce, and the L2 sweep prints them beside each
 * sentence so a human re-reading the report can see that the machine agreed.
 *
 * Every check runs on **generated text only**, never on catalogue strings. The
 * word *premium* appears in real listing copy — "80% Premium Cotton" — and
 * banning it there would be banning Myntra's own product data.
 */

import { rankConfidence } from "@/lib/engine/eligibility";
import type { EngineResult } from "@/lib/engine/types";
import type { Product } from "@/data/types";

export interface Violation {
  rule: string;
  detail: string;
}

/** `edgecase.md` §6.1 E3 — comparative, never evaluative. */
const EVALUATIVES =
  /\b(better|worse|superior|inferior|cheap|cheaper|premium|quality|flimsy|poor|best)\b/i;

/** E4 — no absolute specification claims. */
const ABSOLUTE_TERMS = /\b(gsm|spi|martindale|denier|thread\s?count|rubs)\b/i;
const ABSOLUTE_UNITS = /\b\d+(?:\.\d+)?\s?(gsm|g\/m2|mm|cm|oz|spi|rubs|denier)\b/i;

/**
 * *"Anything implying the shopper's size or shape is forbidden. That is L2 and a
 * different product"* (`edgecase.md` §10).
 *
 * `evals.md` §4.3 lists the bare pronoun *you* alongside the phrases, but it
 * cannot be read literally: the document's own model sentences are *"20% lighter
 * than the Levi's 501 **you** bought in March"* and *"the tee **you** bought in
 * June"*, and naming the anchor as the shopper's own garment is a separate,
 * mandatory rule. What is banned is the body, so the phrases are what is checked.
 */
const BODY_REFERENCE =
  /\b(your body|your size|your shape|your figure|your build|fits? you|flatters? you|on your frame)\b/i;

/** Forbidden without lab data, which Myntra does not have. */
const DURABILITY = /\b(lasts?|durable|long[-\s]?lasting|hard[-\s]?wearing|wears? well)\b/i;

/**
 * Every rule that can be checked from a sentence and the result that produced
 * it. `product` is the viewed garment, needed for the "short name only" rule.
 */
export function checkVerdict(result: EngineResult, product: Product): Violation[] {
  const violations: Violation[] = [];
  const sentence = result.sentence;
  if (!sentence) return violations;

  const fail = (rule: string, detail: string) => violations.push({ rule, detail });

  if (result.claims.length > 2) {
    fail("claim count", `${result.claims.length} claims, cap is 2`);
  }

  const evaluative = sentence.match(EVALUATIVES);
  if (evaluative) fail("banned evaluative", `"${evaluative[0]}"`);

  const absolute = sentence.match(ABSOLUTE_TERMS) ?? sentence.match(ABSOLUTE_UNITS);
  if (absolute) fail("banned absolute", `"${absolute[0]}"`);

  const body = sentence.match(BODY_REFERENCE);
  if (body) fail("body reference", `"${body[0]}"`);

  const durability = sentence.match(DURABILITY);
  if (durability) fail("durability claim", `"${durability[0]}"`);

  for (const claim of result.claims) {
    if (rankConfidence(claim.confidence) < rankConfidence("medium")) {
      fail("confidence floor", `${claim.source} at ${claim.confidence}`);
    }
  }

  // Every verdict names the anchor garment; an invitation and a silence have no
  // anchor to name.
  if (result.state.startsWith("VERDICT_")) {
    if (!result.anchor) fail("anchor named", "no anchor on a verdict");
    else if (!sentence.includes(result.anchor.phrase)) {
      fail("anchor named", `"${result.anchor.phrase}" missing from the sentence`);
    }
  }

  // The full listing title never appears — real ones run to "The Pant Project
  // Men Indigo Blue Slim Fit Stretchable Cotton Jeans" (`edgecase.md` §6.4).
  const titles = [product.name, result.anchor?.product.name].filter(Boolean) as string[];
  for (const title of titles) {
    if (sentence.includes(title)) fail("short name only", `full title "${title}"`);
  }

  return violations;
}

/**
 * The same rules over any other generated string — Tier 2's prose paragraph and
 * its evidence rows (`architectureplan.md` §8.2).
 *
 * `checkVerdict` covers the one sentence Tier 1 renders, but the sheet puts
 * several more paragraphs of generated English in front of the same reader, and
 * a banned evaluative is no less banned for being two taps deep. Only the rules
 * that are properties of the *text* apply here; claim count, the confidence
 * floor and "name the anchor" are properties of the result and stay above.
 */
export function checkProse(text: string, label = "prose"): Violation[] {
  const violations: Violation[] = [];
  const fail = (rule: string, detail: string) =>
    violations.push({ rule, detail: `${label}: ${detail}` });

  const evaluative = text.match(EVALUATIVES);
  if (evaluative) fail("banned evaluative", `"${evaluative[0]}"`);

  const absolute = text.match(ABSOLUTE_TERMS) ?? text.match(ABSOLUTE_UNITS);
  if (absolute) fail("banned absolute", `"${absolute[0]}"`);

  const body = text.match(BODY_REFERENCE);
  if (body) fail("body reference", `"${body[0]}"`);

  const durability = text.match(DURABILITY);
  if (durability) fail("durability claim", `"${durability[0]}"`);

  return violations;
}
