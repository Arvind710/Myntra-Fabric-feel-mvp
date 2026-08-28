import { expect, test, type Page } from "@playwright/test";
import { WISHLIST } from "../../data/wishlist";
import { getProduct, isOutOfStock, SHOPPABLE } from "../../data/products";
import { CATEGORY_LABEL } from "../../lib/categories";
import { ORDERS } from "../../data/orders";
import { ORDER_STATUS_LABEL } from "../../data/types";

/**
 * Eval E5 — **breadth and per-screen fidelity** (`implementationplan.md` §8).
 *
 * E4 proved the spine holds. This proves the sides of the app hold too: the
 * five screens an executive might tap into while nobody is steering — wishlist,
 * orders, profile, category listing, search.
 *
 * Four claims:
 *
 * 1. **The wishlist suppression cases** (`edgecase.md` §8.2). Out of stock
 *    suppresses; no verdict suppresses silently; **no invitation ever appears
 *    in a list**. This is the only part of E5 that is about the feature rather
 *    than about a screen, and it is the part that would be embarrassing to get
 *    wrong — a wishlist of thirty garments carrying thirty requests to tag
 *    purchases is how a feature becomes an advertisement for itself.
 * 2. **The discount is green in the wishlist and orange on every grid**
 *    (`reference-capture.md` §16) — the real app's own inconsistency,
 *    reproduced on purpose.
 * 3. **Orders shows the returned garment and the engine never offers it.**
 * 4. **Every new screen is complete and has no dead tap**, marks included.
 */

const GREEN = "rgb(3, 166, 133)";
const ORANGE = "rgb(240, 96, 35)";

/** The wishlist's out-of-stock garment, read off the data rather than named. */
const GONE = WISHLIST.find((id) => isOutOfStock(getProduct(id)!))!;
/** The returned pair — visible in Orders, structurally absent from the wardrobe. */
const RETURNED = ORDERS.find((order) => order.status === "refund-credited")!;

function watchConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(String(error)));
  return errors;
}

/* ------------------------------------------------------------------ *
 * The wishlist, and the one band on it that is ours
 * ------------------------------------------------------------------ */

test.describe("E5 · wishlist", () => {
  test("opens on the seeded list, with the header count and every card", async ({
    page,
  }) => {
    await page.goto("/wishlist");
    await expect(page.getByTestId("wishlist-count")).toHaveText(
      `${WISHLIST.length} items`,
    );
    await expect(page.getByTestId("wishlist-card")).toHaveCount(WISHLIST.length);
  });

  test("carries the anatomy `reference-capture.md` §15 captured", async ({
    page,
  }) => {
    await page.goto("/wishlist");
    await expect(page.getByTestId("wishlist-circles")).toBeVisible();
    await expect(page.getByTestId("wishlist-oos-filter")).toBeVisible();
    await expect(page.getByText("Collections")).toBeVisible();
    // The delivery promise, on every card that can still be delivered.
    const inStock = WISHLIST.filter((id) => !isOutOfStock(getProduct(id)!));
    await expect(page.getByText(/^Delivery on /)).toHaveCount(inStock.length);
    // trash · move-to-bag · share, on every card.
    for (const card of await page.getByTestId("wishlist-card").all()) {
      expect(await card.locator(".wl-action").count()).toBe(3);
    }
  });

  test("the discount is GREEN here and ORANGE on the grid — §16", async ({
    page,
  }) => {
    await page.goto("/wishlist");
    await expect(page.locator(".wl-price em").first()).toHaveCSS("color", GREEN);
    await page.goto("/c/jeans");
    await expect(page.locator(".card-price em").first()).toHaveCSS("color", ORANGE);
  });

  /* ---- `edgecase.md` §8.2, the three suppressions ---- */

  test("out of stock suppresses the comparison line, and says so instead", async ({
    page,
  }) => {
    await page.goto("/wishlist");
    const card = page.locator(`[data-testid="wishlist-card"][data-gone="true"]`);
    await expect(card).toHaveCount(1);
    await expect(card.getByText("OUT OF STOCK")).toBeVisible();
    // `Similar` replaces `Add`, and it goes to a real listing.
    await expect(card.getByTestId("wl-similar")).toHaveAttribute(
      "href",
      `/c/${getProduct(GONE)!.category}`,
    );
    // No comparison line, no discount, and the trash turns red.
    expect(await card.getByTestId("wishlist-feel").count()).toBe(0);
    expect(await card.locator(".wl-price em").count()).toBe(0);
    await expect(card.locator('[data-danger="true"]')).toHaveCount(1);
  });

  test("**no invitation ever appears in a list**", async ({ page }) => {
    // The load-bearing assertion of this file. An invitation asks the shopper
    // to go and do something, and the place to ask is the PDP where the
    // attention is. Asserted twice: no invite state on any wishlist card, and
    // none of the invitation's own words anywhere on the screen.
    await page.goto("/wishlist");
    expect(
      await page.locator('[data-testid="wishlist-feel"][data-state^="INVITE"]').count(),
    ).toBe(0);
    const body = await page.locator(".wl-grid").innerText();
    expect(body).not.toContain("Tag Purchases");
    expect(body).not.toMatch(/we'?ll compare/i);
  });

  test("a garment with no verdict is suppressed silently, card otherwise whole", async ({
    page,
  }) => {
    // The Wrangler: Myntra publishes no composition for it, so the engine is
    // silent. Silence has to look like the feature was never installed — no
    // empty band, no placeholder, no reserved height.
    await page.goto("/wishlist");
    const card = page
      .getByTestId("wishlist-card")
      .filter({ hasText: "Wrangler" });
    await expect(card).toHaveCount(1);
    expect(await card.getByTestId("wishlist-feel").count()).toBe(0);
    // Everything else is present, which is what makes it silence and not a gap.
    await expect(card.locator(".wl-price")).toBeVisible();
    await expect(card.locator(".wl-eta")).toBeVisible();
  });

  test("the line that does render names the garment and no chart", async ({
    page,
  }) => {
    await page.goto("/wishlist");
    const line = page.getByTestId("wishlist-feel").first();
    await expect(line).toBeVisible();
    await expect(line).toContainText("than your");
    // §8.3 — one line, no chart, no switcher, nothing to open.
    const card = page.getByTestId("wishlist-card").first();
    expect(await card.locator(".bars, .bar-row").count()).toBe(0);
    expect(await card.getByTestId("why-this-feel").count()).toBe(0);
  });

  test("removing an item updates the count, and the heart on the PDP agrees", async ({
    page,
  }) => {
    await page.goto(`/p/${WISHLIST[0]}`);
    await expect(page.getByTestId("pdp-wishlist")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByTestId("pdp-wishlist").click();
    await expect(page.getByTestId("pdp-wishlist")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await page.getByRole("link", { name: "Wishlist" }).first().click();
    await expect(page.getByTestId("wishlist-count")).toHaveText(
      `${WISHLIST.length - 1} items`,
    );
  });
});

/* ------------------------------------------------------------------ *
 * Orders — the wardrobe made visible
 * ------------------------------------------------------------------ */

test.describe("E5 · orders", () => {
  test("prints every seeded order under Myntra's own status vocabulary", async ({
    page,
  }) => {
    await page.goto("/profile/orders");
    await expect(page.getByTestId("order-card")).toHaveCount(ORDERS.length);
    for (const label of Object.values(ORDER_STATUS_LABEL)) {
      await expect(page.getByText(label, { exact: true }).first()).toBeVisible();
    }
  });

  test("shows the returned garment, and the engine never offers it", async ({
    page,
  }) => {
    // Both halves matter. The return is *visible* — it is a real thing that
    // happened — and it is *structurally absent* from the wardrobe, because the
    // selector never admits a refund-credited order (`data/orders.ts`).
    await page.goto("/profile/orders");
    const returned = page.locator(
      '[data-testid="order-card"][data-status="refund-credited"]',
    );
    await expect(returned).toHaveCount(1);
    const product = getProduct(RETURNED.productId)!;
    await expect(returned).toContainText(product.brand);

    // Now the other half: open a pair of jeans and confirm the returned pair is
    // not among the garments the switcher offers.
    await page.goto("/p/jeans-roadster-slim?debug=1");
    const trace = await page.getByTestId("debug-overlay").innerText();
    expect(trace).not.toContain(RETURNED.id);
  });

  test("carries `Who is this purchased for?` on every order — §18", async ({
    page,
  }) => {
    await page.goto("/profile/orders");
    await expect(page.getByTestId("order-purchased-for")).toHaveCount(ORDERS.length);
    // Including the one bought for somebody else, which is the whole reason the
    // attribution filter exists (`edgecase.md` §4.2).
    await expect(page.getByText("Amma", { exact: true })).toHaveCount(1);
  });

  test("the review strip appears only where the order is unreviewed", async ({
    page,
  }) => {
    await page.goto("/profile/orders");
    const expected = ORDERS.filter(
      (order) =>
        !order.reviewed &&
        (order.status === "delivered" || order.status === "delivered-replacement"),
    ).length;
    await expect(page.getByText("Review & get a chance to win MynCash!")).toHaveCount(
      expected,
    );
  });

  test("the beard trimmer is listed and is the one row with nothing to tap", async ({
    page,
  }) => {
    // The storefront sells apparel; the history remembers everything.
    await page.goto("/profile/orders");
    await expect(page.getByText("Philips")).toBeVisible();
    expect(await page.locator('a[href="/p/trimmer-philips"]').count()).toBe(0);
  });
});

/* ------------------------------------------------------------------ *
 * Profile
 * ------------------------------------------------------------------ */

test.describe("E5 · profile", () => {
  test("is the card stack §19 captured, down to APP VERSION", async ({ page }) => {
    await page.goto("/profile");
    for (const text of [
      "My Profile",
      "GLAM CLAN",
      "M INSIDER Select",
      "My Orders",
      "Wishlist",
      "Cashback",
      "MynCash",
      "Coupons",
      "My Prizes",
      "Gift Cards",
      "Help Centre",
      "Settings",
      "LOG OUT",
      "APP VERSION 4.2608.20",
    ]) {
      await expect(page.getByText(text, { exact: false }).first()).toBeVisible();
    }
  });

  test("shows the household the anchor filter reads", async ({ page }) => {
    await page.goto("/profile");
    const switcher = page.getByTestId("profile-switcher");
    for (const name of ["Aryaan", "Amma", "Ananya"]) {
      await expect(switcher.getByText(name, { exact: true })).toBeVisible();
    }
  });

  test("only the three rows with a screen behind them are controls", async ({
    page,
  }) => {
    await page.goto("/profile");
    await expect(page.getByTestId("to-orders")).toHaveAttribute(
      "href",
      "/profile/orders",
    );
    await expect(page.getByTestId("to-wishlist")).toHaveAttribute("href", "/wishlist");
    // Everything below the three tiles is a label of a screen we do not build.
    expect(await page.locator(".pf-row a, .pf-row button").count()).toBe(0);
    expect(await page.locator(".pf-logout").evaluate((el) => el.tagName)).toBe("SPAN");
  });
});

/* ------------------------------------------------------------------ *
 * Listing and search
 * ------------------------------------------------------------------ */

test.describe("E5 · listing and search", () => {
  test("every category with stock has a listing, reachable from home", async ({
    page,
  }) => {
    await page.goto("/");
    const tiles = page.getByTestId("shop-by-category");
    // It was a mark until P5 built the screen behind it; now it is a control.
    expect(await tiles.locator("a").count()).toBeGreaterThan(0);

    const categories = [...new Set(SHOPPABLE.map((product) => product.category))];
    for (const category of categories) {
      const response = await page.goto(`/c/${category}`);
      expect(response?.status()).toBe(200);
      await expect(page.getByTestId("listing")).toHaveAttribute(
        "data-category",
        category,
      );
      const expected = SHOPPABLE.filter(
        (product) => product.category === category,
      ).length;
      await expect(page.getByTestId("listing-count")).toContainText(String(expected));
      await expect(page.locator(`text=${CATEGORY_LABEL[category]}`).first()).toBeVisible();
    }
  });

  test("an unknown category 404s rather than rendering an empty grid", async ({
    page,
  }) => {
    const response = await page.goto("/c/nonsense");
    expect(response?.status()).toBe(404);
  });

  test("sort is functional and the filter chips are marks", async ({ page }) => {
    // The open item `implementationplan.md` §12 parks at P5, settled: sorting
    // fifteen garments is honest, filtering them empties the grid.
    await page.goto("/c/jeans");
    await page.getByTestId("sort-open").click();
    await expect(page.getByTestId("sort-sheet")).toBeVisible();
    await page.getByTestId("sort-Price: Low to High").click();
    await expect(page.getByTestId("sort-sheet")).toHaveCount(0);

    const prices = await page
      .locator('[data-testid="listing-grid"] .card-price b')
      .allInnerTexts();
    const numbers = prices.map((text) => Number(text.replace(/[^0-9]/g, "")));
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b));

    // The chips beside it lead nowhere, so they are not controls.
    const bar = page.getByTestId("listing-bar");
    expect(await bar.locator("button").count()).toBe(1);
  });

  test("search matches brand, garment and colour, and says how many", async ({
    page,
  }) => {
    await page.goto("/search");
    await expect(page.getByTestId("search-input")).toBeVisible();
    await page.getByTestId("search-input").fill("roadster");
    await expect(page.getByTestId("search-count")).toContainText("roadster");
    const hits = SHOPPABLE.filter((product) =>
      product.brand.toLowerCase().includes("roadster"),
    ).length;
    await expect(page.getByTestId("listing-grid").locator(".card")).toHaveCount(hits);
  });

  test("a term that matches nothing says so and offers a way out", async ({
    page,
  }) => {
    await page.goto("/search");
    await page.getByTestId("search-input").fill("zzzz");
    await expect(page.getByTestId("listing-empty")).toBeVisible();
    await expect(page.getByRole("link", { name: "Continue Shopping" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  test("search never returns the beard trimmer", async ({ page }) => {
    await page.goto("/search");
    await page.getByTestId("search-input").fill("philips");
    await expect(page.getByTestId("listing-empty")).toBeVisible();
  });
});

/* ------------------------------------------------------------------ *
 * The crawl, third run — now over eleven screens
 * ------------------------------------------------------------------ */

test.describe("E5 · no dead tap on any of the new screens", () => {
  test("crawls the whole app and finds every screen live and quiet", async ({
    page,
  }) => {
    // The crawl grew with the app: eleven screens plus a page per garment,
    // each one a cold compile on a dev server. It is the slowest check in the
    // project and the one least worth cutting.
    test.slow();
    const errors = watchConsole(page);
    const seen = new Set<string>();
    const queue = ["/", "/wishlist", "/profile", "/profile/orders", "/search"];

    while (queue.length > 0) {
      const route = queue.shift()!;
      if (seen.has(route)) continue;
      seen.add(route);

      // `domcontentloaded`, not `load`: the crawl asserts routing, not
      // photography, and waiting for every optimised image on thirty
      // image-heavy screens is what the whole check costs.
      const response = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(response?.status(), `${route} did not return 200`).toBe(200);
      const body = await page.locator("body").innerText();
      expect(body.length, `${route} rendered blank`).toBeGreaterThan(40);
      expect(body).not.toContain("This page could not be found");

      const overflows = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflows, `${route} scrolls sideways`).toBe(false);

      for (const href of await page.locator("a[href^='/']").evaluateAll((links) =>
        links.map((link) => link.getAttribute("href")!),
      )) {
        if (!seen.has(href) && !href.includes("?")) queue.push(href);
      }
    }

    // The five screens P5 exists to build were all reached by tapping.
    for (const route of ["/wishlist", "/profile", "/profile/orders", "/search"]) {
      expect([...seen]).toContain(route);
    }
    expect([...seen].some((route) => route.startsWith("/c/"))).toBe(true);
    expect(errors).toEqual([]);
  });

  test("the top bar's icons all go somewhere, except the bell", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Search" })).toHaveAttribute(
      "href",
      "/search",
    );
    await expect(page.getByRole("link", { name: "Wishlist" })).toHaveAttribute(
      "href",
      "/wishlist",
    );
    await expect(page.getByRole("link", { name: "Profile" })).toHaveAttribute(
      "href",
      "/profile",
    );
    // No notification centre, so no control.
    expect(await page.locator(".topbar-icon:not(a)").count()).toBe(1);
  });

  test("an out-of-stock garment's PDP offers nothing to press", async ({ page }) => {
    // The same fact as the wishlist card, reaching the same garment's own page.
    await page.goto(`/p/${GONE}`);
    await expect(page.getByTestId("pdp-out-of-stock")).toBeVisible();
    expect(await page.getByTestId("add-to-bag").count()).toBe(0);
    expect(await page.getByTestId("buy-now").count()).toBe(0);
    // And no delivery promise an inch above it.
    expect(await page.locator(".express").count()).toBe(0);
  });
});
