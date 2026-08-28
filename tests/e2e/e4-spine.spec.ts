import { expect, test, type Page } from "@playwright/test";
import { PLATFORM_FEE } from "../../lib/store/pricing";
import { getProduct, SHOPPABLE } from "../../data/products";

/**
 * Eval E4 — **the path holds** (`implementationplan.md` §7, `evals.md` §7.1
 * and §7.3).
 *
 * E3 asked whether the feature is right. This asks whether an executive can
 * walk the app without finding a dead end — a different and, on the day,
 * louder failure. *"An executive finding a dead tap costs more than any bug in
 * the engine."*
 *
 * Three claims, in order of how much they would cost to be wrong about:
 *
 * 1. **Every tappable element resolves**, and the two that must not be tappable
 *    provably are not.
 * 2. **The cold open runs end to end** — home → PDP → verdict → sheet → switch
 *    anchor → bag → checkout → order — in one session, with no console error.
 * 3. **The loop closes.** The garment bought in step 2 is an anchor on the next
 *    PDP. That is the compounding argument, and it is the one thing in this
 *    phase that is an argument rather than a screen.
 */

const HERO = "jeans-roadster-slim";
/** A second pair of jeans, so the bought Roadster can turn up in its switcher. */
const OTHER_JEANS = "jeans-hrx-skinny";
const ORANGE = "rgb(240, 96, 35)";

/** Console errors are a failure, not noise — `evals.md` §7.1 says so outright. */
function watchConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(String(error)));
  return errors;
}

/* ------------------------------------------------------------------ *
 * §7.1 — route coverage
 * ------------------------------------------------------------------ */

test.describe("E4 · every tappable element resolves", () => {
  test("crawls every link reachable from home and finds no dead route", async ({
    page,
  }) => {
    // The crawl grew with the app: eleven screens plus a page per garment,
    // each one a cold compile on a dev server. It is the slowest check in the
    // project and the one least worth cutting.
    test.slow();
    const errors = watchConsole(page);
    const seen = new Set<string>();
    const queue = ["/", "/bag", `/p/${HERO}`];

    while (queue.length > 0) {
      const route = queue.shift()!;
      if (seen.has(route)) continue;
      seen.add(route);

      // `domcontentloaded`, not `load`: the crawl asserts routing, not
      // photography, and waiting for every optimised image on thirty
      // image-heavy screens is what the whole check costs.
      const response = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(response?.status(), `${route} did not return 200`).toBe(200);

      // Not a blank render: something is on the page, and it is not Next's 404.
      const body = await page.locator("body").innerText();
      expect(body.length, `${route} rendered blank`).toBeGreaterThan(40);
      expect(body).not.toContain("This page could not be found");

      // No horizontal scroll — the commonest fidelity tell, and a new route is
      // where it reappears.
      const overflows = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflows, `${route} scrolls sideways`).toBe(false);

      for (const href of await page.locator("a[href^='/']").evaluateAll((links) =>
        links.map((link) => link.getAttribute("href")!),
      )) {
        // `?debug=1` and friends are dev flags, unreachable by tapping.
        if (!seen.has(href) && !href.includes("?")) queue.push(href);
      }
    }

    // A crawl that discovers nothing passes for the wrong reason: every garment
    // in the catalogue must have been reachable by tapping.
    for (const product of SHOPPABLE) {
      expect([...seen], `/p/${product.id} was never linked to`).toContain(
        `/p/${product.id}`,
      );
    }
    expect(errors).toEqual([]);
  });

  test("`fwd` and `LUXE` are provably non-tappable, not merely unhandled", async ({
    page,
  }) => {
    // `architectureplan.md` §5 — *there is no such thing as an inert-but-
    // clickable control in this build*. Three separate claims, because markup
    // alone is not proof: not a link, not a button, and inert to the pointer.
    await page.goto("/");
    for (const id of ["tab-fwd", "tab-luxe"]) {
      const tab = page.getByTestId(id);
      await expect(tab).toBeVisible();
      expect(await tab.evaluate((el) => el.tagName)).toBe("SPAN");
      expect(await tab.getAttribute("href")).toBeNull();
      expect(await tab.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe(
        "none",
      );
      await expect(tab).toHaveAttribute("aria-disabled", "true");
    }
    // And the two that are tabs really are.
    await expect(page.getByTestId("tab-home")).toHaveAttribute("href", "/");
    await expect(page.getByTestId("tab-bag")).toHaveAttribute("href", "/bag");
  });

  test("non-apparel has no product page and nothing links to one", async ({
    page,
  }) => {
    // The beard trimmer is a real purchase and it stays in the order history,
    // where it proves the engine cannot see it (`edgecase.md` §4.3). It is not
    // a screen: a trimmer with `Select Size · Onesize` and a size
    // recommendation above it is a page this artefact has no reason to draw.
    await page.goto("/");
    expect(await page.locator('a[href="/p/trimmer-philips"]').count()).toBe(0);

    const response = await page.goto("/p/trimmer-philips");
    expect(response?.status()).toBe(404);
  });

  test("the modules with no screen behind them render as marks, not controls", async ({
    page,
  }) => {
    // These lead to screens that do not exist. They render — the home feed is
    // unrecognisable without them — and they contain nothing clickable, which
    // is what keeps the crawl above honest.
    //
    // **`shop-by-category` left this list at P5** and is asserted as a control
    // in `e5-breadth.spec.ts`: its screen now exists, so the same rule that
    // made it a mark makes it a link. The category circles stayed, and not for
    // want of a screen — they read `Fashion · Beauty · Footwear`, storefronts
    // that no listing over fifteen garments could honestly stand behind.
    await page.goto("/");
    for (const id of [
      "category-circles",
      "quick-actions",
      "filter-bar",
      "audience-tabs",
    ]) {
      await expect(page.getByTestId(id)).toBeVisible();
      expect(
        await page.getByTestId(id).locator("a, button").count(),
        `${id} contains a control with nowhere to go`,
      ).toBe(0);
    }
  });
});

/* ------------------------------------------------------------------ *
 * The home feed itself
 * ------------------------------------------------------------------ */

test.describe("E4 · home is the app, in the captured order", () => {
  test("carries the modules `reference-capture.md` §13 leads with", async ({
    page,
  }) => {
    await page.goto("/");
    for (const id of [
      "topbar",
      "audience-tabs",
      "category-circles",
      "banners",
      "continue-browsing",
      "myntra-recommends",
      "shop-by-category",
      "quick-actions",
      "filter-bar",
      "grid-feed",
      "tabbar",
    ]) {
      await expect(page.getByTestId(id), `${id} is missing from home`).toBeVisible();
    }

    /*
     * `Buy It Again` is a real Myntra chip, and ours is read off the wardrobe:
     * Aryaan's Levi's are in it because they bought them.
     *
     * It is no longer the chip the module lands on — a row of garments the
     * shopper already owns is the wrong first impression of a feature that
     * compares against garments the shopper already owns (`lib/feed.ts`) — so
     * the check taps it, which also proves the chips switch the row.
     */
    const recommends = page.getByTestId("myntra-recommends");
    await expect(recommends).not.toContainText("Levis");
    await recommends.getByText("Buy It Again").click();
    await expect(recommends).toContainText("Levis");
  });

  test("the discount renders orange on the grid", async ({ page }) => {
    // `reference-capture.md` §16 — orange on grids, green in the wishlist. The
    // inconsistency is the real app's and reproducing it is the point.
    await page.goto("/");
    const discount = page.locator(".card-price em").first();
    await expect(discount).toBeVisible();
    expect(await discount.evaluate((el) => getComputedStyle(el).color)).toBe(ORANGE);
  });

  test("the search placeholder rotates", async ({ page }) => {
    // The single most recognisable motion on Myntra's home screen. A still
    // search field reads as a screenshot rather than as the app.
    await page.goto("/");
    const field = page.getByTestId("search-placeholder");
    const first = await field.innerText();
    await expect(field).not.toHaveText(first, { timeout: 8000 });
  });
});

/* ------------------------------------------------------------------ *
 * §7.3 — the cold open, and §8.3 — the loop
 * ------------------------------------------------------------------ */

test.describe("E4 · the rehearsed run", () => {
  test("home → PDP → verdict → sheet → switch anchor → bag → checkout → order", async ({
    page,
  }) => {
    const errors = watchConsole(page);

    // Home, and into the hero garment from the grid — a tap, not a URL.
    await page.goto("/");
    await page.locator(`a[href="/p/${HERO}"]`).first().click();
    await expect(page.getByTestId("tier1")).toBeVisible();

    // The verdict, and the sheet behind it.
    const sentence = await page.getByTestId("engine-sentence").innerText();
    await page.getByTestId("why-this-feel").click();
    await expect(page.getByTestId("tier2")).toBeVisible();

    // Switch the anchor with the sheet open — the stale-sentence bug, checked
    // once more here because this is the run that happens in the room.
    await page.getByTestId("anchor-switcher").click();
    await page.getByTestId("switcher-menu").getByText("Flying Machine").first().click();
    await expect(page.getByTestId("engine-sentence")).not.toHaveText(sentence);
    await page.getByRole("button", { name: /Okay, Got it|Close/ }).first().click();

    // Size, bag, and the count on two bars at once.
    await page.getByRole("button", { name: "32", exact: true }).click();
    await page.getByTestId("add-to-bag").click();
    await expect(page.getByTestId("pdp-bag-count")).toHaveText("1");

    await page.getByTestId("go-to-bag").click();
    await expect(page.getByTestId("bag")).toBeVisible();

    // The total is the catalogue's arithmetic, not an authored number.
    const hero = getProduct(HERO)!;
    await expect(page.getByTestId("total-amount")).toHaveText(
      `₹${(hero.price + PLATFORM_FEE).toLocaleString("en-IN")}`,
    );

    await page.getByTestId("place-order").click();
    await expect(page.getByTestId("address")).toBeVisible();
    await page.getByTestId("continue-to-payment").click();
    await expect(page.getByTestId("payment")).toBeVisible();
    await page.getByTestId("pay").click();

    await expect(page.getByTestId("order")).toBeVisible();
    await expect(page.getByTestId("order-id")).toHaveText("o-live-1");
    // Myntra's own field, and the one the whole attribution filter turns on.
    await expect(page.getByTestId("purchased-for")).toContainText("Aryaan");

    expect(errors).toEqual([]);
  });

  test("the loop closes — the garment just bought is an anchor on the next PDP", async ({
    page,
  }) => {
    // `edgecase.md` §8.3, and the compounding argument the pitch rests on.
    // Every navigation below is a tap: the wardrobe lives in the session, and a
    // reload would reset it to the seeded baseline on purpose.
    await page.goto(`/p/${HERO}`);
    await page.getByRole("button", { name: "32", exact: true }).click();
    await page.getByTestId("add-to-bag").click();
    await page.getByTestId("go-to-bag").click();
    await page.getByTestId("place-order").click();
    await page.getByTestId("continue-to-payment").click();
    await page.getByTestId("pay").click();
    await expect(page.getByTestId("order")).toBeVisible();

    await page.getByTestId("continue-shopping").click();
    await page.locator(`a[href="/p/${OTHER_JEANS}"]`).first().click();
    await expect(page.getByTestId("tier1")).toBeVisible();

    await page.getByTestId("why-this-feel").click();
    await page.getByTestId("anchor-switcher").click();
    await expect(page.getByTestId("switcher-menu")).toContainText("Roadster");
  });

  test("buying a garment and viewing it again gives OWNED", async ({ page }) => {
    // `edgecase.md` §8.3, third row. `OWNED` resolves before eligibility, so it
    // holds for a garment bought thirty seconds ago as surely as for one bought
    // last year.
    await page.goto(`/p/${HERO}`);
    await page.getByRole("button", { name: "32", exact: true }).click();
    await page.getByTestId("add-to-bag").click();
    await page.getByTestId("go-to-bag").click();
    await page.getByTestId("place-order").click();
    await page.getByTestId("continue-to-payment").click();
    await page.getByTestId("pay").click();
    await page.getByTestId("continue-shopping").click();

    await page.locator(`a[href="/p/${HERO}"]`).first().click();
    await expect(page.getByTestId("tier1")).toHaveAttribute("data-state", "OWNED");
  });

  test("a refresh resets the session to the seeded baseline", async ({ page }) => {
    // State is in memory on purpose (`lib/store/AppStore.tsx`): the rehearsed
    // path starts from the same world every time, and a stray purchase from an
    // earlier run cannot change a sentence in the room.
    await page.goto(`/p/${HERO}`);
    await page.getByRole("button", { name: "32", exact: true }).click();
    await page.getByTestId("add-to-bag").click();
    await expect(page.getByTestId("pdp-bag-count")).toHaveText("1");

    await page.reload();
    await expect(page.getByTestId("pdp-bag-count")).toHaveCount(0);
    await expect(page.getByTestId("tier1")).not.toHaveAttribute("data-state", "OWNED");
  });

  test("Add to Bag without a size asks for one rather than guessing", async ({
    page,
  }) => {
    /*
     * It used to ask with an invented line. `reference-capture.md` §26 captured
     * Myntra's own answer — a bottom sheet — so that is what opens now, and E8
     * is where the sheet itself is examined. What matters here, on the spine, is
     * unchanged: nothing is guessed and nothing reaches the bag.
     */
    await page.goto(`/p/${HERO}`);
    await page.getByTestId("add-to-bag").click();
    await expect(page.getByTestId("size-picker")).toBeVisible();
    await expect(page.getByTestId("pdp-bag-count")).toHaveCount(0);
  });

  test("the bag is empty on a cold open, and says so in Myntra's words", async ({
    page,
  }) => {
    await page.goto("/bag");
    await expect(page.getByTestId("bag-empty")).toContainText("Hey, it feels so light!");
    await expect(page.getByTestId("tabbar")).toBeVisible();
  });
});
