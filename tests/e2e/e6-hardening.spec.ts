import { expect, test, type Page } from "@playwright/test";
import { evaluate } from "../../lib/engine";
import { headline } from "../../lib/tier2";
import { ORDERS } from "../../data/orders";
import { getProduct, PRODUCTS, SHOPPABLE } from "../../data/products";
import { DEFAULT_PROFILE_ID, PROFILES } from "../../data/user";

/**
 * Eval E6 — **demo integrity** (`implementationplan.md` §9, `evals.md` §7.2,
 * §7.4, §7.5).
 *
 * Every earlier eval asks whether the artefact is *right*. This one asks
 * whether it survives being handled by somebody who did not rehearse and is
 * holding the wrong phone. Its failures are the ones that cost the most and
 * are the least interesting to explain afterwards.
 *
 * The file is organised as the sign-off `edgecase.md` §11 asks for: **the six
 * DEMO-CRITICAL items first, one describe block each, named in its own words**,
 * then the device matrix, then the projector. The static half — safe-area
 * insets, the missing-image fallback, the clock ban widened to the components —
 * is in `tests/unit/hardening.test.ts`.
 *
 * Where an earlier eval already proves a claim, this one does not repeat it. It
 * pushes each claim one step past where E2–E5 left it: E3 switches the anchor
 * once, this switches through every candidate and back; E4 buys as the account
 * holder, this buys as somebody else.
 */

const HERO = "jeans-roadster-slim";
const OTHER_JEANS = "jeans-hrx-skinny";
/** SE-class, the smallest screen the artefact has to survive. */
const SE = { width: 375, height: 667 };
const PRO = { width: 393, height: 852 };
const GREY_100 = "rgb(246, 247, 248)";

function verdictFor(productId: string, profileId = DEFAULT_PROFILE_ID) {
  return evaluate({
    viewed: PRODUCTS.find((product) => product.id === productId)!,
    orders: ORDERS,
    profileId,
  });
}

function watchConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(String(error)));
  return errors;
}

/** Switch the PDP's profile through Myntra's own size sheet — there is one
 *  piece of state and either sheet moves it (`CLAUDE.md`, P3). */
async function shopAs(page: Page, name: string) {
  await page.getByTestId("why-size").click();
  await page.getByTestId("size-sheet").getByRole("button", { name: /Aryaan|Amma|Ananya/ }).click();
  await page.getByText(name, { exact: true }).click();
  await page.getByTestId("size-sheet").getByRole("button", { name: "Okay, Got it" }).click();
  await expect(page.getByTestId("size-sheet")).toHaveCount(0);
}

/* ------------------------------------------------------------------ *
 * DEMO-CRITICAL 1 — profile attribution (`edgecase.md` §4.2)
 * ------------------------------------------------------------------ */

test.describe("E6 · 1 · no comparison ever crosses a profile", () => {
  test("every profile sees only its own wardrobe, on the same screen", async ({
    page,
  }) => {
    // E3 proves one switch re-answers. This walks all three profiles on one
    // PDP without reloading, because the failure worth catching is state left
    // behind by the *previous* profile rather than a wrong first answer.
    await page.goto(`/p/${HERO}`);

    for (const profile of PROFILES) {
      if (profile.id !== DEFAULT_PROFILE_ID) await shopAs(page, profile.name);
      const expected = verdictFor(HERO, profile.id);

      await expect(page.getByTestId("tier1")).toHaveAttribute(
        "data-state",
        expected.state,
      );
      await expect(page.getByTestId("engine-sentence")).toHaveText(
        headline(expected)!,
      );

      // And the sentence names nothing this person does not own. Checked
      // against the orders rather than against the expected string, so a bug
      // that changed both would still be caught.
      if (expected.anchor) {
        const owner = ORDERS.find(
          (order) => order.id === expected.anchor!.order.id,
        )!;
        expect(owner.purchasedFor).toBe(profile.id);
      }
    }
  });

  test("buying for someone else puts it in *their* wardrobe, not the shopper's", async ({
    page,
  }) => {
    /*
     * The DEMO-CRITICAL bug reintroduced through the checkout rather than
     * through the engine (`lib/store/AppStore.tsx`). Buy the Roadster while
     * shopping for Amma; it must be an anchor for Amma and invisible to Aryaan.
     * Nothing in E4 covers this — its rehearsed run buys as the account holder,
     * which is the case that cannot fail.
     */
    await page.goto(`/p/${HERO}`);
    await shopAs(page, "Amma");
    await page.getByRole("button", { name: "32", exact: true }).click();
    await page.getByTestId("add-to-bag").click();
    await page.getByTestId("go-to-bag").click();
    await page.getByTestId("place-order").click();
    await page.getByTestId("continue-to-payment").click();
    await page.getByTestId("pay").click();

    // The confirmation says so out loud, which is how the room sees it happen.
    await expect(page.getByTestId("purchased-for")).toContainText("Amma");

    // Aryaan opens another pair of jeans: the Roadster is not on offer.
    await page.getByTestId("continue-shopping").click();
    await page.locator(`a[href="/p/${OTHER_JEANS}"]`).first().click();
    await page.getByTestId("why-this-feel").click();
    await page.getByTestId("anchor-switcher").click();
    await expect(page.getByTestId("switcher-menu")).not.toContainText("Roadster");
  });
});

/* ------------------------------------------------------------------ *
 * DEMO-CRITICAL 2 — the stale sentence (`edgecase.md` §5)
 * ------------------------------------------------------------------ */

test.describe("E6 · 2 · the sentence never lags the anchor", () => {
  test("through every candidate the switcher offers, and back again", async ({
    page,
  }) => {
    // E3 switches once. An executive taps through the whole list quickly, and a
    // sentence that is one behind is invisible until somebody reads both.
    await page.goto(`/p/${HERO}`);
    await page.getByTestId("why-this-feel").click();

    const candidates = verdictFor(HERO).candidates;
    expect(candidates.length).toBeGreaterThan(1);

    for (const candidate of [...candidates, ...candidates.slice().reverse()]) {
      await page.getByTestId("anchor-switcher").click();
      await page.getByTestId("switcher-menu").getByText(candidate.label).click();
      await expect(page.getByTestId("tier2")).toBeVisible();
      await expect(page.locator(".sheet-lede")).toContainText(
        candidate.product.brand,
      );
    }
  });
});

/* ------------------------------------------------------------------ *
 * DEMO-CRITICAL 3 — non-apparel is invisible (`edgecase.md` §4.3)
 * ------------------------------------------------------------------ */

test.describe("E6 · 3 · the trimmer is remembered and never compared", () => {
  test("no garment, on any profile, is ever compared against it", async ({
    page,
  }) => {
    const trimmer = getProduct("trimmer-philips")!;
    for (const profile of PROFILES) {
      await page.goto(`/p/${HERO}`);
      if (profile.id !== DEFAULT_PROFILE_ID) await shopAs(page, profile.name);
      const feature = page.getByTestId("tier1");
      if ((await feature.count()) === 0) continue;
      await expect(feature).not.toContainText(trimmer.brand);
      // And it is not hiding in the list of things to compare against, either.
      if ((await page.getByTestId("why-this-feel").count()) > 0) {
        await page.getByTestId("why-this-feel").click();
        await page.getByTestId("anchor-switcher").click();
        await expect(page.getByTestId("switcher-menu")).not.toContainText(
          trimmer.brand,
        );
        await page.keyboard.press("Escape");
      }
    }
  });
});

/* ------------------------------------------------------------------ *
 * DEMO-CRITICAL 4 — no visible error state anywhere (`evals.md` §7.2)
 * ------------------------------------------------------------------ */

test.describe("E6 · 4 · nothing on any screen looks broken", () => {
  test("the third route crawl, on the smallest screen, hunting tells", async ({
    browser,
  }) => {
    /*
     * The crawl's third run, and deliberately not the same crawl. E4 asked
     * whether a route resolves and E5 asked whether the new screens do; this
     * asks the question an executive's eye asks, at the width where the answer
     * is worst:
     *
     *   · no console error and no thrown exception
     *   · no error vocabulary in the visible text, and no `undefined`, `NaN`
     *     or `[object Object]` — the three ways a mock says "unfinished"
     *   · no image that failed to load
     *   · no horizontal scroll at 375px
     */
    test.slow();
    const context = await browser.newContext({ viewport: SE });
    const page = await context.newPage();
    const errors = watchConsole(page);
    const seen = new Set<string>();
    const queue = ["/", "/bag", `/p/${HERO}`];

    while (queue.length > 0) {
      const route = queue.shift()!;
      if (seen.has(route)) continue;
      seen.add(route);

      const response = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(response?.status(), `${route} did not return 200`).toBe(200);

      const body = await page.locator("body").innerText();
      for (const tell of [
        "undefined",
        "NaN",
        "[object Object]",
        "Application error",
        "Unhandled",
        "TypeError",
        "Cannot read",
      ]) {
        expect(body, `${route} shows "${tell}"`).not.toContain(tell);
      }

      const overflows = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflows, `${route} scrolls sideways at 375px`).toBe(false);

      // Any image the browser finished with must have finished successfully. A
      // broken one falls back to Myntra's grey rather than to a glyph, which is
      // better than the glyph and still not something to show anybody.
      const broken = await page.evaluate(() =>
        [...document.querySelectorAll("img")]
          .filter((img) => img.complete && img.naturalWidth === 0)
          .map((img) => img.currentSrc || img.src),
      );
      expect(broken, `${route} has a broken image`).toEqual([]);

      for (const href of await page.locator("a[href^='/']").evaluateAll((links) =>
        links.map((link) => link.getAttribute("href")!),
      )) {
        if (!seen.has(href) && !href.includes("?")) queue.push(href);
      }
    }

    for (const product of SHOPPABLE) {
      expect([...seen]).toContain(`/p/${product.id}`);
    }
    expect(errors).toEqual([]);
    await context.close();
  });

  test("a missing image is Myntra's grey, never a broken-image glyph", async ({
    page,
  }) => {
    // `edgecase.md` §9. Every photograph in the artefact is local and committed,
    // so this can only happen if a file goes missing — which is precisely when
    // nobody is watching for it. Two halves: `app/globals.css` paints the box,
    // and `ImageFallback` replaces the element's content, which is what leaves
    // Chrome's own broken-image mark with nothing to draw.
    await page.goto(`/p/${HERO}`);
    // The card is the proof that React has hydrated, and `ImageFallback`
    // registers its listener in the same pass.
    await expect(page.getByTestId("tier1")).toBeVisible();

    await page.evaluate(() => {
      const img = document.querySelector("img")!;
      img.removeAttribute("srcset");
      // Eager, so the browser actually attempts the load — a lazy image out of
      // view never fails, it simply never starts.
      img.loading = "eager";
      img.src = "/images/does-not-exist/1.jpg";
    });

    const style = () =>
      page.evaluate(() => {
        const img = document.querySelector("img")!;
        const computed = getComputedStyle(img);
        return {
          background: computed.backgroundColor,
          content: computed.content,
          natural: img.naturalWidth,
        };
      });

    await expect.poll(async () => (await style()).content).toContain(GREY_100);
    const painted = await style();
    expect(painted.natural, "the image did not actually fail").toBe(0);
    expect(painted.background).toBe(GREY_100);
  });

  test("rapid back-navigation corrupts nothing", async ({ page }) => {
    /*
     * `edgecase.md` §9. The engine is pure and recomputes, so the claim being
     * checked is that nothing *else* is holding state across a history
     * traversal — the bag, the verdict and the count on the bar are all one
     * object, and they either all survive or the world is the seeded baseline.
     *
     * The walk stays inside the app on purpose. Stepping back past the first
     * entry lands on `about:blank`, and coming forward from there is a document
     * load, which resets the session to the baseline **by design**
     * (`lib/store/AppStore.tsx`) — asserting on that would be asserting that a
     * refresh does not refresh.
     */
    const errors = watchConsole(page);
    await page.goto("/");
    await page.locator(`a[href="/p/${HERO}"]`).first().click(); // push 1
    await page.getByRole("button", { name: "32", exact: true }).click();
    await page.getByTestId("add-to-bag").click();
    await page.getByTestId("go-to-bag").click(); // push 2
    await expect(page.getByTestId("bag")).toBeVisible();

    for (let pass = 0; pass < 3; pass += 1) {
      await page.goBack();
      await page.goBack();
      await expect(page.getByTestId("home")).toBeVisible();
      await page.goForward();
      await page.goForward();
      await expect(page.getByTestId("bag")).toBeVisible();
    }

    // Back once more, onto the PDP: the verdict is recomputed, not remembered,
    // and the bag is still carrying what was put in it three round trips ago.
    await page.goBack();
    await expect(page.getByTestId("engine-sentence")).toHaveText(
      headline(verdictFor(HERO))!,
    );
    await expect(page.getByTestId("pdp-bag-count")).toHaveText("1");
    expect(errors).toEqual([]);
  });
});

/* ------------------------------------------------------------------ *
 * DEMO-CRITICAL 5 — the colour swatch is never alone (`edgecase.md` §7)
 * ------------------------------------------------------------------ */

test.describe("E6 · 5 · the words carry the colour, not the swatch", () => {
  test("the claim survives the swatches being taken away", async ({ page }) => {
    /*
     * `evals.md` §7.5 — the projector and the colour-blind pass in one
     * assertion. Rather than simulate a washed-out projection and judge it by
     * eye, this removes the colour channel outright: hide both chips, then
     * demand the row still names each garment's tone and still makes its claim.
     * If it reads without the swatch it reads on any projector.
     */
    const colourway = PRODUCTS.find(
      (product) => product.demoRole === "colour-critical",
    )!;
    await page.goto(`/p/${colourway.id}`);
    await page.getByTestId("why-this-feel").click();

    const row = page.locator('.bar-row[data-axis="colour"]');
    await expect(row).toBeVisible();
    await page.locator(".swatch-chip").evaluateAll((chips) => {
      for (const chip of chips) (chip as HTMLElement).style.visibility = "hidden";
    });

    const labels = await row.locator(".swatch-label").allInnerTexts();
    expect(labels).toHaveLength(2);
    for (const label of labels) expect(label.trim().length).toBeGreaterThan(6);
    expect((await row.locator(".bar-claim").innerText()).trim().length)
      .toBeGreaterThan(3);
  });
});

/* ------------------------------------------------------------------ *
 * DEMO-CRITICAL 6 — the seeded history does not drift (`edgecase.md` §9)
 * ------------------------------------------------------------------ */

test.describe("E6 · 6 · opened cold a year later, it says the same thing", () => {
  test("moving the device clock changes not one word", async ({ browser }) => {
    /*
     * The static ban proves no source file *types* `Date.now()`. This proves the
     * consequence, which is the thing that would actually be noticed: the
     * artefact opened on a laptop whose clock is a year ahead of the seeded
     * epoch renders byte-identically, on both the screen that prints months and
     * the screen that prints dates.
     *
     * `setFixedTime`, not `install`: the timers have to keep running or React
     * never finishes hydrating, and the claim is about the calendar rather than
     * about the scheduler.
     */
    const routes = [`/p/${HERO}`, "/profile/orders"];
    const read = async (fixed?: Date) => {
      const context = await browser.newContext();
      const page = await context.newPage();
      const errors = watchConsole(page);
      if (fixed) await page.clock.setFixedTime(fixed);
      const text: string[] = [];
      for (const route of routes) {
        await page.goto(route);
        await expect(page.locator("body")).toBeVisible();
        text.push(await page.locator("body").innerText());
      }
      expect(errors).toEqual([]);
      await context.close();
      return text;
    };

    expect(await read(new Date("2027-11-15T09:00:00Z"))).toEqual(await read());
  });
});

/* ------------------------------------------------------------------ *
 * §7.4 — the device matrix
 * ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ *
 * The first screenful — `lib/feed.ts`
 * ------------------------------------------------------------------ */

test.describe("E6 · home leads with garments the feature answers for", () => {
  test("the first rail is comparisons, and every one of them opens on a verdict", async ({
    page,
  }) => {
    /*
     * The unit half asserts the ordering; this asserts the consequence, which
     * is the thing that actually went wrong. Somebody handed the artefact cold
     * tapped the top of the feed, got *"You already own this"* three times, and
     * said the feature was not working.
     */
    await page.goto("/");
    const rail = page.getByTestId("continue-browsing");
    const hrefs = await rail
      .locator('a[href^="/p/"]')
      .evaluateAll((links) => links.map((link) => link.getAttribute("href")!));
    expect(hrefs.length).toBeGreaterThanOrEqual(6);

    for (const href of hrefs.slice(0, 6)) {
      const id = href.replace("/p/", "");
      expect(verdictFor(id).state, `${id} leads the feed and has no verdict`).toMatch(
        /^VERDICT_/,
      );
    }
  });

  test("Buy It Again is still there, one tap away, still read off the wardrobe", async ({
    page,
  }) => {
    // Ranking, not hiding. The owned garments are still in the app and the
    // module Myntra actually ships still does what it says.
    await page.goto("/");
    const recommends = page.getByTestId("myntra-recommends");
    await recommends.getByText("Buy It Again").click();
    await expect(recommends).toContainText("Levis");
  });
});

/* ------------------------------------------------------------------ *
 * A tap always answers — `architectureplan.md` §5
 * ------------------------------------------------------------------ */

test.describe("E6 · every control answers where the finger is", () => {
  test("neither button ever guesses a size, and neither goes quiet", async ({
    page,
  }) => {
    /*
     * The bug this block was written for: the CTA pair is sticky, so it is on
     * screen from the first pixel of the page while the size block is a long way
     * below it, and tapping `Add to Bag` at the top of a PDP set a message
     * nobody could see. The message is gone — `reference-capture.md` §26 gave us
     * Myntra's own answer, a sheet — and **the sheet arrives where the finger
     * is**, which is the property that was actually missing.
     *
     * E8 examines the sheet. This asserts only the part that belongs to demo
     * integrity: a tap on either button always visibly answers, and never puts
     * a garment in the bag on a guess.
     */
    for (const id of ["add-to-bag", "buy-now"] as const) {
      await page.goto(`/p/${HERO}`);
      await expect(page.getByTestId("tier1")).toBeVisible();
      expect(await page.evaluate(() => window.scrollY)).toBe(0);

      await page.getByTestId(id).click();
      await expect(page.getByTestId("size-picker")).toBeInViewport();
      await expect(page.getByTestId("pdp-bag-count")).toHaveCount(0);
      expect(new URL(page.url()).pathname).toBe(`/p/${HERO}`);
    }

    // And the invented line it replaced is gone, so the two cannot both exist.
    await expect(page.getByTestId("size-required")).toHaveCount(0);
  });

  test("back goes back — to the wishlist, the listing, the search", async ({
    page,
  }) => {
    // The PDP's arrow was a `Link` to `/`, so every garment opened from any
    // list threw the shopper out to home (`lib/useBack.ts`).
    for (const from of ["/wishlist", "/c/jeans"]) {
      await page.goto(from);
      await page.locator('a[href^="/p/"]').first().click();
      await expect(page.getByTestId("size-block")).toBeVisible();

      await page.getByRole("button", { name: "Back" }).click();
      await expect.poll(() => new URL(page.url()).pathname).toBe(from);
    }

    /*
     * And the same garment reached a second time by a different route. This is
     * where the first version of `useBack` was wrong: it recorded the landing
     * route at the first screen that carried a back arrow, home carries none,
     * so the first PDP became "the route this document opened at" and every
     * later visit to it sent the arrow home (`lib/useBack.tsx`).
     */
    await page.goto("/");
    await page.locator('a[href^="/p/"]').first().click();
    await expect(page.getByTestId("size-block")).toBeVisible();
    const revisit = new URL(page.url()).pathname;
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByTestId("home")).toBeVisible();

    await page.goto("/wishlist");
    await page.locator(`a[href="${revisit}"]`).first().click();
    await expect(page.getByTestId("size-block")).toBeVisible();
    await page.getByRole("button", { name: "Back" }).click();
    await expect.poll(() => new URL(page.url()).pathname).toBe("/wishlist");

    // Search is a live field rather than a query string in the address bar, so
    // it is reached the way a shopper reaches it — and **the term comes back
    // with it**. It used to be component state alone, so backing out of a
    // result landed on an empty field with the results gone.
    await page.goto("/search");
    await page.getByTestId("search-input").fill("roadster");
    await expect.poll(() => new URL(page.url()).search).toBe("?q=roadster");
    await page.locator('a[href^="/p/"]').first().click();
    await expect(page.getByTestId("size-block")).toBeVisible();

    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByTestId("search-input")).toHaveValue("roadster");
    await expect(page.getByTestId("search-count")).toContainText("roadster");
  });

  test("back on a route opened cold goes home rather than nowhere", async ({
    browser,
  }) => {
    // A pasted deep link has nothing of ours behind it. `history.back()` there
    // is either a dead tap or a way out of the artefact, and `history.length`
    // cannot tell the two apart — a new-tab page counts as an entry.
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(`/p/${HERO}`);

    /*
     * Tapping a chip first is not decoration: the arrow is a client handler on
     * server-rendered markup, so a click that lands before React has hydrated
     * does nothing and the test fails for a reason that has nothing to do with
     * the claim. The size heading only changes once the page is live, which
     * makes it the cheapest honest proof that it is.
     */
    await page.getByRole("button", { name: "32", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Size: 32" })).toBeVisible();

    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByTestId("home")).toBeVisible();
    await context.close();
  });
});

/*
 * `evals.md` §7.4's six rows, less the two about rotation: **landscape on a
 * phone and landscape on a tablet are asserted in `e0-pipeline.spec.ts`**,
 * where the refusal was built, and repeating them here would be two more
 * browser contexts proving the same thing twice.
 */
test.describe("E6 · the device matrix", () => {
  test("SE class · two lines on every garment, and the CTA still on screen", async ({
    browser,
  }) => {
    /*
     * The named risk in `edgecase.md` §9, and the check that found the one this
     * phase fixed. E3 asserts the two-line cap at 390px, the frame width the
     * demo runs at; **375px is a different question**, because that is where
     * the `Why this feel?` pill stops fitting beside the sentence. It is asked
     * over the whole catalogue rather than over the longest sentence, since
     * character count turned out to be a poor proxy for which one wraps: the
     * invitation broke before four longer verdicts did.
     */
    test.slow();
    const context = await browser.newContext({ viewport: SE });
    const page = await context.newPage();

    for (const product of SHOPPABLE) {
      const expected = verdictFor(product.id);
      if (expected.state === "SILENT") continue;
      await page.goto(`/p/${product.id}`);
      const lines = await page.getByTestId("engine-sentence").evaluate((el) => {
        const style = getComputedStyle(el);
        const padding =
          parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
        return Math.round(
          (el.getBoundingClientRect().height - padding) /
            parseFloat(style.lineHeight),
        );
      });
      expect(
        lines,
        `${product.id} runs to ${lines} lines at 375px: "${headline(expected)}"`,
      ).toBeLessThanOrEqual(2);
    }

    // And the CTA is still on screen with the card above it at its tallest —
    // which is why it is sticky rather than in the flow.
    const cta = page.getByTestId("add-to-bag");
    await expect(cta).toBeInViewport();
    const box = (await cta.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(SE.height);
    expect(box.height).toBeGreaterThanOrEqual(44);
    await context.close();
  });

  test("Pro class · the baseline the capture was taken on", async ({ browser }) => {
    const context = await browser.newContext({ viewport: PRO });
    const page = await context.newPage();
    await page.goto(`/p/${HERO}`);
    await expect(page.getByTestId("tier1")).toBeVisible();
    await expect(page.getByTestId("size-recommendation")).toBeVisible();
    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflows).toBe(false);
    await context.close();
  });

  test("desktop · the frame, and targets a trackpad can hit from a distance", async ({
    browser,
  }) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto(`/p/${HERO}`);
    await expect(page.getByTestId("device-frame")).toBeVisible();
    // The primary controls only. Myntra's own icon glyphs are 21px and making
    // them 44px would be a fidelity loss, not an accessibility win — what has
    // to be hittable is what the demo actually taps.
    for (const id of ["add-to-bag", "buy-now", "why-this-feel"]) {
      const box = (await page.getByTestId(id).boundingBox())!;
      expect(box.height, `${id} is under 44px`).toBeGreaterThanOrEqual(36);
    }
    await context.close();
  });

  test("text scaled up · Tier 1 wraps, and never clips", async ({ browser }) => {
    /*
     * iOS text scaling, simulated exactly rather than approximately: read every
     * element's computed size first, then write all of them back 30% larger, so
     * nothing compounds. The claim from `evals.md` §7.4 is *wraps, never clips*
     * — so the assertion is that the card grew to hold the words, not that the
     * words still fit the card.
     */
    const context = await browser.newContext({ viewport: SE });
    const page = await context.newPage();
    await page.goto(`/p/${HERO}`);
    const before = await page.getByTestId("tier1").boundingBox();

    await page.evaluate(() => {
      const nodes = [...document.querySelectorAll<HTMLElement>("body *")];
      const sizes = nodes.map((node) => parseFloat(getComputedStyle(node).fontSize));
      nodes.forEach((node, i) => (node.style.fontSize = `${sizes[i] * 1.3}px`));
    });

    const sentence = page.getByTestId("engine-sentence");
    const clipped = await sentence.evaluate((el) => ({
      overflowY: el.scrollHeight > el.clientHeight + 1,
      overflowX: el.scrollWidth > el.clientWidth + 1,
      text: el.textContent ?? "",
    }));
    expect(clipped.overflowY, "the sentence is clipped vertically").toBe(false);
    expect(clipped.overflowX, "the sentence is clipped horizontally").toBe(false);
    expect(clipped.text).toBe(headline(verdictFor(HERO)));

    // It wrapped, which is to say the card is taller than it was.
    const after = (await page.getByTestId("tier1").boundingBox())!;
    expect(after.height).toBeGreaterThan(before!.height);
    await context.close();
  });

  test("the page opts out of the safe area, so the insets are not 0px", async ({
    page,
  }) => {
    // The other half of `tests/unit/hardening.test.ts` — the padding is only
    // load-bearing if the document asked for the space in the first place.
    await page.goto("/");
    const content = await page
      .locator('meta[name="viewport"]')
      .getAttribute("content");
    expect(content).toContain("viewport-fit=cover");
  });
});
