import { expect, test } from "@playwright/test";
import { evaluate } from "../../lib/engine";
import { headline } from "../../lib/tier2";
import { ORDERS } from "../../data/orders";
import { PRODUCTS, SHOPPABLE } from "../../data/products";
import { shortName } from "../../lib/engine";
import { DEFAULT_PROFILE_ID } from "../../data/user";

/**
 * Eval E2, browser half (`implementationplan.md` §5).
 *
 * The engine's own correctness is asserted in `tests/unit/engine.test.ts`, where
 * it is cheap. What can only be checked here is that the words the engine
 * produces are the words the page actually renders, that every garment in the
 * catalogue resolves to a working URL, and that the overlay stays behind its
 * flag.
 *
 * **Tier 1 renders `headline()`, not `result.sentence`** — the two-line form
 * `edgecase.md` §6.4 requires, with the anchor collapsed to its possessive short
 * name and only the lead claim kept. The full sentence is what Tier 2 opens
 * with. Both derive from one claims array, so this still asserts that what is on
 * screen came from the engine and not from a second copy of the verdict.
 */

test.describe("E2 · every garment resolves, and says what the engine says", () => {
  for (const product of SHOPPABLE) {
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
        await expect(page.getByTestId("engine-sentence")).toHaveText(headline(result)!);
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
    await expect(rendered).toHaveText(headline(base)!);

    await page.getByRole("link", { name: "switch · stale" }).click();
    await expect(rendered).not.toHaveText(headline(base)!);
    await expect(rendered).toContainText(shortName(stale.product));
  });
});
