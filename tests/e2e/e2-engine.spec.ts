import { expect, test } from "@playwright/test";
import { evaluate } from "../../lib/engine";
import { ORDERS } from "../../data/orders";
import { PRODUCTS } from "../../data/products";
import { DEFAULT_PROFILE_ID } from "../../data/user";

/**
 * Eval E2, browser half (`implementationplan.md` §5).
 *
 * The engine's own correctness is asserted in `tests/unit/engine.test.ts`, where
 * it is cheap. What can only be checked here is that the sentence the engine
 * produces is the sentence the page actually renders, that every garment in the
 * catalogue resolves to a working URL, and that the overlay stays behind its
 * flag.
 */

test.describe("E2 · every garment resolves, and says what the engine says", () => {
  for (const product of PRODUCTS) {
    test(`${product.id}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });

      const response = await page.goto(`/p/${product.id}`);
      expect(response?.status()).toBe(200);

      const result = evaluate({
        viewed: product,
        orders: ORDERS,
        profileId: DEFAULT_PROFILE_ID,
      });

      if (result.sentence) {
        await expect(page.getByTestId("engine-sentence")).toHaveText(result.sentence);
      } else {
        // Abstention is absence. It has to be indistinguishable from restraint,
        // because it *is* restraint (`edgecase.md` §9).
        await expect(page.getByTestId("debug-overlay")).toHaveCount(0);
      }

      expect(errors, `console errors on ${product.id}`).toEqual([]);
    });
  }
});

test.describe("E2 · the overlay stays behind its flag", () => {
  test("is absent until the flag is typed", async ({ page }) => {
    await page.goto("/p/jeans-roadster-slim");
    await expect(page.getByTestId("debug-overlay")).toHaveCount(0);
  });

  test("renders the anchor, the axes and the gate when it is", async ({ page }) => {
    await page.goto("/p/jeans-roadster-slim?debug=1");
    const overlay = page.getByTestId("debug-overlay");
    await expect(overlay).toBeVisible();
    await expect(overlay).toContainText("VERDICT_CONTRAST");
    await expect(overlay).toContainText("Levis 511 jeans");
    await expect(overlay).toContainText("weight");
    await expect(overlay).toContainText("all four conditions hold");
  });

  test("nothing links to it — dev-only means unreachable by tapping", async ({ page }) => {
    // `architectureplan.md` §14, confirmed again at P7.
    for (const path of ["/", "/p/jeans-roadster-slim"]) {
      await page.goto(path);
      expect(await page.locator('a[href*="debug=1"]').count(), path).toBe(0);
    }
  });
});

test.describe("E2 · switching the anchor regenerates the sentence", () => {
  test("the stale-sentence bug cannot ship", async ({ page }) => {
    // The most likely defect in this feature (`edgecase.md` §5), so it is
    // asserted against the rendered page and not only against the engine.
    const base = evaluate({
      viewed: PRODUCTS.find((p) => p.id === "jeans-roadster-slim")!,
      orders: ORDERS,
      profileId: DEFAULT_PROFILE_ID,
    });
    const stale = base.candidates.find((c) => c.beyondHorizon)!;

    const rendered = page.getByTestId("engine-sentence");
    await page.goto("/p/jeans-roadster-slim?debug=1");
    await expect(rendered).toHaveText(base.sentence!);

    await page.getByRole("link", { name: "switch · stale" }).click();
    await expect(rendered).not.toHaveText(base.sentence!);
    await expect(rendered).toContainText(stale.phrase);
  });
});
