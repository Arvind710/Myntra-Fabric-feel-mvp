import { describe, expect, it } from "vitest";
import { BAR_FULL_SCALE } from "@/lib/config";
import { checkProse } from "@/lib/content-rules";
import { evaluate, shortBrand, shortName } from "@/lib/engine";
import { listingName } from "@/lib/listing";
import {
  barRows,
  evidenceRows,
  headline,
  inviteProse,
  liveColour,
  MAX_ROWS,
  proseText,
  sentenceParts,
  wishlistLine,
} from "@/lib/tier2";
import { distribution } from "@/components/pdp/Reviews";
import { suggestSize } from "@/lib/size";
import { ORDERS } from "@/data/orders";
import { PRODUCTS } from "@/data/products";
import { PROFILES } from "@/data/user";

/**
 * Eval E3, the half that does not need a browser (`implementationplan.md` §6).
 *
 * Tier 2 puts several more paragraphs of generated English in front of the same
 * reader that Tier 1's one sentence reaches, and eval E2 only ever checked the
 * sentence. Everything below runs the same content rules over every string the
 * sheet can produce, across the whole catalogue and every profile — which is
 * cheap precisely because `lib/tier2.ts` imports no React.
 */

/** Every result the demo can reach: each garment, seen by each profile. */
function everyResult() {
  return PROFILES.flatMap((profile) =>
    PRODUCTS.map((product) => ({
      product,
      profile,
      result: evaluate({ viewed: product, orders: ORDERS, profileId: profile.id }),
    })),
  );
}

describe("E3 · the sheet's prose obeys the content rules", () => {
  it("says nothing banned, on any garment, for any profile", () => {
    const violations: string[] = [];
    for (const { product, profile, result } of everyResult()) {
      const text = result.state.startsWith("INVITE_") || !result.sentence
        ? inviteProse(result, product)
        : proseText(result, product);
      for (const violation of checkProse(text, `${product.id}/${profile.id}`)) {
        violations.push(`${violation.rule} — ${violation.detail}`);
      }
    }
    expect(violations).toEqual([]);
  });

  it("says nothing banned in an evidence row either", () => {
    const violations: string[] = [];
    for (const { product, profile, result } of everyResult()) {
      for (const row of evidenceRows(result, product)) {
        for (const violation of checkProse(row.body, `${product.id}/${profile.id}/${row.source}`)) {
          violations.push(`${violation.rule} — ${violation.detail}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it("never writes a paragraph about a comparison it did not make", () => {
    // A silence or an invitation has no anchor, and prose() must not invent one.
    for (const { product, result } of everyResult()) {
      if (result.anchor) continue;
      expect(proseText(result, product)).toBe("");
    }
  });

  it("agrees with its own subject — 'this pair', never 'this jeans'", () => {
    for (const { product, result } of everyResult()) {
      if (!result.anchor) continue;
      expect(proseText(result, product)).not.toMatch(/this (jeans|track pants) is/);
    }
  });
});

describe("E3 · Tier 1's two-line form", () => {
  it("obeys the content rules, on every garment, for every profile", () => {
    // Tier 1 is the line most people read and the only one some of them read,
    // so it is held to exactly what `checkVerdict` holds the sentence to.
    const violations: string[] = [];
    for (const { product, profile, result } of everyResult()) {
      const line = headline(result);
      if (!line) continue;
      for (const violation of checkProse(line, `${product.id}/${profile.id}`)) {
        violations.push(`${violation.rule} — ${violation.detail}`);
      }
    }
    expect(violations).toEqual([]);
  });

  it("still names the anchor — the rule that survives the collapse", () => {
    // `evals.md` §4.3: every verdict names the garment it compared against. The
    // anchor *phrase* is what shortens; the anchor itself never disappears.
    for (const { result } of everyResult()) {
      if (!result.state.startsWith("VERDICT_")) continue;
      expect(headline(result), result.sentence!).toContain(
        shortName(result.anchor!.product),
      );
    }
  });

  it("never truncates the verdict clause", () => {
    // The one inviolable half of `edgecase.md` §6.4. Whatever else is dropped,
    // the words carrying the finding are still there.
    for (const { result } of everyResult()) {
      if (!result.claims.length) continue;
      const claim = result.claims[0];
      // Case-insensitive: the lead claim opens the line and is capitalised
      // there, exactly as it is at the head of the full sentence.
      const line = headline(result)!.toLowerCase();
      expect(
        line.includes(claim.comparative.toLowerCase()) ||
          line.includes(claim.qualitative.toLowerCase()),
        `${claim.source}: "${headline(result)}"`,
      ).toBe(true);
    }
  });

  it("is shorter than the sentence wherever there was something to drop", () => {
    for (const { result } of everyResult()) {
      if (!result.state.startsWith("VERDICT_")) continue;
      expect(headline(result)!.length).toBeLessThanOrEqual(result.sentence!.length);
    }
  });

  it("passes states with no anchor straight through", () => {
    // OWNED and both invitations are already short and have nothing to collapse.
    for (const { result } of everyResult()) {
      if (result.anchor) continue;
      expect(headline(result)).toBe(result.sentence);
    }
  });
});

describe("E3 · the opening pill", () => {
  it("splits every sentence the catalogue can produce at its connector", () => {
    for (const { result } of everyResult()) {
      // Only a verdict is split. An invitation opens the sheet with its own
      // pill ("No comparison yet") because it is not a comparison, and OWNED
      // never opens the sheet at all.
      if (!result.state.startsWith("VERDICT_") || !result.sentence) continue;
      const parts = sentenceParts(result.sentence);
      expect(parts.pill, result.sentence).not.toBe("");
      // Nothing is lost in the split: the two halves rebuild the sentence.
      expect(`${parts.pill} ${parts.rest}`.trim()).toBe(result.sentence);
      // The pill is the verdict, not the whole paragraph.
      expect(parts.pill.length, result.sentence).toBeLessThan(result.sentence.length);
    }
  });

  it("puts the whole thing in the pill when there is no connector", () => {
    expect(sentenceParts("Nothing to compare.")).toEqual({
      pill: "Nothing to compare",
      rest: "",
    });
  });
});

describe("E3 · the diverging bars", () => {
  it("never shows more than three rows, colour counted as one of them", () => {
    for (const { product, result } of everyResult()) {
      const bars = barRows(result).length;
      const colour = liveColour(result) ? 1 : 0;
      expect(bars + colour, product.id).toBeLessThanOrEqual(MAX_ROWS);
      // The chart and the evidence list describe the same rows, always.
      expect(evidenceRows(result, product).length, product.id).toBe(bars + colour);
    }
  });

  it("is not normalised — the scale is fixed, not fitted to what is on screen", () => {
    /*
     * The claim in `context.md` §2.1, made checkable: a bar's length is a
     * function of its own delta and nothing else. If the chart were normalised,
     * the same delta would draw differently depending on what it was shown
     * beside — so the test computes the length from the delta alone and demands
     * the component's number match.
     */
    for (const { result } of everyResult()) {
      for (const row of barRows(result)) {
        const delta = result.deltas.find((entry) => entry.axis === row.axis)!;
        expect(row.fraction).toBeCloseTo(
          Math.min(delta.normalised / BAR_FULL_SCALE, 1),
          10,
        );
      }
    }
  });

  it("fills towards the pole the sentence would name", () => {
    for (const { result } of everyResult()) {
      for (const row of barRows(result)) {
        const delta = result.deltas.find((entry) => entry.axis === row.axis)!;
        expect(row.towards).toBe(delta.direction === "more" ? "more" : "less");
      }
    }
  });

  it("never renders a colour swatch without tone words", () => {
    // `edgecase.md` §11, DEMO-CRITICAL. The words are what a projector and a
    // colour-blind viewer are left with.
    for (const { product, result } of everyResult()) {
      const colour = liveColour(result);
      if (!colour) continue;
      const row = evidenceRows(result, product).find((entry) => entry.source === "colour");
      expect(row, product.id).toBeDefined();
      expect(row!.body.trim().length).toBeGreaterThan(0);
    }
  });
});

describe("E3 · the listing title", () => {
  it("never prints the brand twice", () => {
    for (const product of PRODUCTS) {
      const rendered = `${product.brand} ${listingName(product)}`;
      const brand = product.brand.toLowerCase();
      const occurrences = rendered.toLowerCase().split(brand).length - 1;
      expect(occurrences, rendered).toBe(1);
    }
  });

  it("keeps the fit and fabric words a shopper is reading off the page", () => {
    const roadster = PRODUCTS.find((p) => p.id === "jeans-roadster-slim")!;
    expect(listingName(roadster)).toBe("Men Slim Fit Light Fade Stretchable Jeans");
  });

  it("never returns an empty title", () => {
    for (const product of PRODUCTS) {
      expect(listingName(product).length, product.id).toBeGreaterThan(0);
    }
  });
});

describe("E3 · Myntra's own size recommendation", () => {
  it("reads the size the shopper actually kept, per garment type", () => {
    const jeans = PRODUCTS.find((p) => p.id === "jeans-roadster-slim")!;
    // Arvind bought the Levi's 511 in 32, twice, and kept both.
    expect(suggestSize(jeans, ORDERS, "arvind", PRODUCTS)).toEqual({
      size: "32",
      fromHistory: true,
    });
  });

  it("falls back to the middle of what is in stock, never the first size", () => {
    // `Docs/ss/123.png` — Myntra recommends without rich history, so absence of
    // a wardrobe is not a reason to render nothing. Ananya owns nothing at all.
    const jeans = PRODUCTS.find((p) => p.id === "jeans-roadster-slim")!;
    const guess = suggestSize(jeans, ORDERS, "ananya", PRODUCTS)!;
    expect(guess.fromHistory).toBe(false);
    const available = jeans.sizes.filter((s) => s.available).map((s) => s.label);
    expect(guess.size).not.toBe(available[0]);
    expect(available).toContain(guess.size);
  });

  it("never suggests a size that is sold out", () => {
    for (const profile of PROFILES) {
      for (const product of PRODUCTS) {
        const guess = suggestSize(product, ORDERS, profile.id, PRODUCTS);
        if (!guess) continue;
        const option = product.sizes.find((s) => s.label === guess.size);
        expect(option?.available, `${product.id}/${profile.id}`).toBe(true);
      }
    }
  });

  it("is deterministic", () => {
    const tee = PRODUCTS.find((p) => p.id === "tshirt-hrx-oversized")!;
    expect(suggestSize(tee, ORDERS, "arvind", PRODUCTS)).toEqual(
      suggestSize(tee, ORDERS, "arvind", PRODUCTS),
    );
  });
});

describe("E3 · the ratings breakdown is derived, not invented", () => {
  it("sums to the published count on every product", () => {
    for (const product of PRODUCTS) {
      const buckets = distribution(product.rating.value, product.rating.count);
      expect(buckets.reduce((sum, n) => sum + n, 0), product.id).toBe(
        product.rating.count,
      );
    }
  });

  it("is deterministic", () => {
    expect(distribution(3.81, 1523)).toEqual(distribution(3.81, 1523));
  });
});

describe("E5 · the wishlist line — `architectureplan.md` §8.3", () => {
  it("obeys the content rules, on every garment, for every profile", () => {
    // A third generated sentence gets the same treatment as the other two.
    const violations: string[] = [];
    for (const { product, profile, result } of everyResult()) {
      const line = wishlistLine(result);
      if (!line) continue;
      for (const violation of checkProse(line, `${product.id}/${profile.id}`)) {
        violations.push(`${violation.rule} — ${violation.detail}`);
      }
    }
    expect(violations).toEqual([]);
  });

  it("is silent for every state that is not a verdict — `edgecase.md` §8.2", () => {
    // The load-bearing half. `null` here is what makes *never invite from a
    // list* a property of the sentence layer rather than of a component that
    // could forget to check.
    for (const { product, result } of everyResult()) {
      if (result.state.startsWith("VERDICT_") || result.state === "OWNED") continue;
      expect(wishlistLine(result), `${product.id} · ${result.state}`).toBeNull();
    }
  });

  it("still names the anchor, by brand", () => {
    for (const { result } of everyResult()) {
      if (!result.state.startsWith("VERDICT_")) continue;
      const line = wishlistLine(result)!;
      expect(line).toContain(shortBrand(result.anchor!.product.brand));
    }
  });

  it("is shorter than Tier 1's line, which is the reason it exists", () => {
    // The wishlist card is half a phone wide. If this ever stops holding, the
    // line has grown back into a Tier 1 that does not fit the column.
    for (const { result } of everyResult()) {
      if (!result.state.startsWith("VERDICT_")) continue;
      expect(wishlistLine(result)!.length).toBeLessThanOrEqual(
        headline(result)!.length,
      );
    }
  });
});
