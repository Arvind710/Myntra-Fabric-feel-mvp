import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { evaluate } from "@/lib/engine";
import { feedOrder } from "@/lib/feed";
import { ORDERS } from "@/data/orders";
import { SHOPPABLE } from "@/data/products";
import { DEFAULT_PROFILE_ID, SHIPPING_ADDRESS } from "@/data/user";

/**
 * Eval E6 — **demo integrity, the static half** (`implementationplan.md` §9,
 * `edgecase.md` §9).
 *
 * The browser half lives in `tests/e2e/e6-hardening.spec.ts` and answers the
 * questions only a rendered page can. These three are the ones a stylesheet
 * answers, and each exists because the failure it guards is invisible on the
 * build machine and obvious in the room:
 *
 * - **A bottom bar behind the home indicator.** Every `env()` in the project is
 *   dead code without `viewport-fit: cover`, and every inset added after this
 *   phase is dead code if the next bottom-sticky bar forgets it. Both halves
 *   are checked, so neither can rot alone.
 * - **A broken-image glyph.** `edgecase.md` §9 asks for Myntra's grey. One
 *   global rule is what makes that unforgettable at a call site.
 *
 * All of it reads source rather than a bundle, for the same reason
 * `tokens.test.ts` does: the claim is about the file a person edits next.
 */

const ROOT = path.resolve(__dirname, "../..");

const read = (rel: string) =>
  readFileSync(path.join(ROOT, rel), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

function stylesheets(): string[] {
  const found: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      const rel = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(rel);
      else if (entry.name.endsWith(".css")) found.push(rel);
    }
  };
  walk("app");
  walk("components");
  return found;
}

/** Every `selector { … }` block in a stylesheet, comments already stripped. */
function blocks(css: string): { selector: string; body: string }[] {
  const out: { selector: string; body: string }[] = [];
  for (const match of css.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    const lines = match[1].trim().split("\n");
    out.push({ selector: lines[lines.length - 1].trim(), body: match[2] });
  }
  return out;
}

describe("E6 · the bottom of the screen clears the home indicator", () => {
  it("pads every bottom-sticky bar by the safe-area inset", () => {
    // The rule is discovered rather than listed, so the *next* sticky bar is
    // covered too. Three qualify today — the PDP's CTA pair, the four-tab bar
    // and the checkout's PLACE ORDER — and on a notched iPhone all three would
    // otherwise sit under the home indicator, which is the single most common
    // way a web mock announces itself as a web mock.
    const offenders: string[] = [];
    let checked = 0;
    for (const file of stylesheets()) {
      for (const { selector, body } of blocks(read(file))) {
        if (!body.includes("position: sticky")) continue;
        if (!/bottom:\s*0/.test(body)) continue;
        checked += 1;
        if (!body.includes("safe-area-inset-bottom")) {
          offenders.push(`${file}: ${selector}`);
        }
      }
    }
    expect(offenders).toEqual([]);
    // A discovered check that discovers nothing passes for the wrong reason.
    expect(checked).toBeGreaterThanOrEqual(3);
  });

  it("declares viewport-fit: cover, without which every inset above is 0px", () => {
    // iOS resolves `env(safe-area-inset-*)` to zero unless the page opts out of
    // the safe area. The padding and the opt-out are two halves of one fix and
    // are asserted together so neither can be removed as unused.
    expect(read("app/layout.tsx")).toContain('viewportFit: "cover"');
  });
});

describe("E6 · the clock ban reaches the components too", () => {
  it("finds no `Date.now()` and no bare `new Date()` under app/ or components/", () => {
    /*
     * DEMO-CRITICAL 6 (`edgecase.md` §11). E1 bans the clock in `data/` and
     * `lib/`, which is where the seeded history lives — but a component reading
     * the wall clock drifts the artefact just as surely, and nothing was
     * checking for it. A component is allowed `new Date(iso)` and `Date.parse`:
     * formatting a stored date is not asking what time it is.
     */
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
        const rel = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(rel);
          continue;
        }
        if (!/\.tsx?$/.test(entry.name)) continue;
        const source = read(rel);
        for (const match of source.matchAll(/Date\.now\(\)|new Date\(\s*\)/g)) {
          offenders.push(`${rel}: ${match[0]}`);
        }
      }
    };
    walk("app");
    walk("components");
    expect(offenders).toEqual([]);
  });
});

describe("E6 · a missing image is Myntra's grey, not a broken glyph", () => {
  it("declares the fallback once, globally, so no call site can forget it", () => {
    const globals = read("app/globals.css");
    const rule = blocks(globals).find(({ selector }) => selector === "img");
    expect(rule, "app/globals.css has no bare `img` rule").toBeTruthy();
    expect(rule!.body).toContain("background: var(--grey-100)");
  });

  it("repaints the element too, so Chrome has no mark left to stamp", () => {
    // The background alone leaves Chrome's own broken-image mark in the corner,
    // and no selector can reach a broken image to cover it. `ImageFallback`
    // replaces the element's content instead — and takes its grey from the same
    // token, so the two halves cannot drift apart.
    const fallback = read("components/shell/ImageFallback.tsx");
    expect(fallback).toContain("linear-gradient(var(--grey-100), var(--grey-100))");
    // Capture phase, because `error` on an image does not bubble.
    expect(fallback).toContain('addEventListener("error", onError, true)');
    // And mounted, or none of it runs.
    expect(read("app/layout.tsx")).toContain("<ImageFallback />");
  });
});


describe("E6 · the feed leads with garments the feature can speak about", () => {
  const order = feedOrder(ORDERS, DEFAULT_PROFILE_ID);
  const stateOf = (id: string) =>
    evaluate({
      viewed: SHOPPABLE.find((product) => product.id === id)!,
      orders: ORDERS,
      profileId: DEFAULT_PROFILE_ID,
    }).state;

  it("puts every verdict ahead of every invitation, owned and silent garment", () => {
    /*
     * The bug this was written for did not look like a bug: the catalogue's own
     * order put four garments the shopper already owns among the first seven,
     * so somebody handed the artefact cold tapped three of them, read *"You
     * already own this"* each time, and concluded the feature was broken.
     */
    const rank = order.map((product) => {
      const state = stateOf(product.id);
      if (state.startsWith("VERDICT_")) return 0;
      if (state.startsWith("INVITE_")) return 1;
      return state === "OWNED" ? 2 : 3;
    });
    expect(rank).toEqual([...rank].sort((a, b) => a - b));
  });

  it("opens on a full rail of verdicts — six cards, six comparisons", () => {
    // The rails and the grid all take their first six from here, so this is
    // literally the first screenful.
    for (const product of order.slice(0, 6)) {
      expect(stateOf(product.id), product.id).toMatch(/^VERDICT_/);
    }
  });

  it("ranks rather than hides — the whole catalogue is still in it, once", () => {
    // Including the abstention product, which simply sorts last. A feed that
    // fixed the first impression by dropping garments would be a different and
    // much worse answer.
    expect([...order].map((p) => p.id).sort()).toEqual(
      SHOPPABLE.map((p) => p.id).sort(),
    );
  });

  it("is deterministic, and stable within a rank", () => {
    expect(feedOrder(ORDERS, DEFAULT_PROFILE_ID).map((p) => p.id)).toEqual(
      order.map((p) => p.id),
    );
    // Ties keep the catalogue's order, so the server and the client agree.
    const verdicts = order.filter((p) => stateOf(p.id).startsWith("VERDICT_"));
    const catalogue = SHOPPABLE.filter((p) => stateOf(p.id).startsWith("VERDICT_"));
    expect(verdicts.map((p) => p.id)).toEqual(catalogue.map((p) => p.id));
  });
});


describe("E8 · the address is one address", () => {
  it("keeps the pincode and the line in agreement", () => {
    // The size sheet and `Review Order` print the pincode on its own beside a
    // delivery date (`reference-capture.md` §26), so it is a field of its own —
    // and a field of its own is a second place for an address to be wrong.
    expect(SHIPPING_ADDRESS.line.endsWith(SHIPPING_ADDRESS.pincode)).toBe(true);
  });

  it("carries no phone number", () => {
    // None was supplied, and a contact field is the one part of an address that
    // could be dialled. Ten consecutive digits would be a phone number.
    expect(SHIPPING_ADDRESS.line).not.toMatch(/\d{10}/);
  });
});
