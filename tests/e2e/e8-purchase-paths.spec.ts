import { expect, test, type Page } from "@playwright/test";
import { getProduct, isOutOfStock, SHOPPABLE } from "../../data/products";
import { PLATFORM_FEE, couponFor } from "../../lib/store/pricing";
import { DELIVERY_DAY } from "../../lib/dates";
import { SHIPPING_ADDRESS } from "../../data/user";

/**
 * Eval E8 — **the two purchase paths** (`evals.md` §9a, `edgecase.md` §11a).
 *
 * It has a file of its own rather than a few more rows in E6 because these are
 * the only screens in the artefact where being wrong costs the shopper **money**
 * rather than credibility — and because the bug that prompted them was invisible
 * to every eval the project had. Buy Now appended the garment to the bag and
 * jumped to the address step, so tapping it on a ₹729 pair of jeans with a
 * ₹479 tee already in the bag placed an order for both, and no screen in
 * between ever said so. Every existing eval passed throughout.
 *
 * The regression check for exactly that is the first test under **Buy Now**,
 * and it is the single most important assertion in this file.
 *
 * Both screens come from `reference-capture.md` §26–27, captured 28 August.
 * Before that the size sheet was a screen this project deliberately would not
 * invent; it is not invented now.
 */

const HERO = "jeans-roadster-slim";
/** A second garment, so "the bag is untouched" has something to be untouched. */
const IN_BAG = "tshirt-hrx-logo-navy";
const GONE = SHOPPABLE.find((product) => isOutOfStock(product))!;

const money = (value: number) => `₹${value.toLocaleString("en-IN")}`;

function watchConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(String(error)));
  return errors;
}

/** Put a garment in the bag by tapping, exactly as a shopper would. */
async function fillBag(page: Page, productId: string, size: string) {
  await page.goto(`/p/${productId}`);
  await page.getByTestId("size-block").getByRole("button", { name: size, exact: true }).click();
  await page.getByTestId("add-to-bag").click();
  await expect(page.getByTestId("pdp-bag-count")).toHaveText("1");
}

/* ------------------------------------------------------------------ *
 * The size sheet — `reference-capture.md` §26
 * ------------------------------------------------------------------ */

test.describe("E8 · the size sheet", () => {
  test("both buttons open it, and it is one sheet with two labels", async ({
    page,
  }) => {
    for (const [id, cta] of [
      ["add-to-bag", "DONE"],
      ["buy-now", "Buy Now"],
    ] as const) {
      await page.goto(`/p/${HERO}`);
      await page.getByTestId(id).click();
      await expect(page.getByTestId("size-picker")).toBeVisible();
      await expect(page.getByTestId("picker-cta")).toHaveText(cta);
      // Everything above the button is the same sheet.
      await expect(
        page.getByTestId("size-picker").getByRole("heading", { name: "Select Size" }),
      ).toBeVisible();
      await expect(page.locator(".picker-chip")).toHaveCount(
        getProduct(HERO)!.sizes.length,
      );
    }
  });

  test("carries every element of §26, and none of the three we cannot source", async ({
    page,
  }) => {
    const product = getProduct(HERO)!;
    await page.goto(`/p/${HERO}`);
    await page.getByTestId("add-to-bag").click();
    const sheet = page.getByTestId("size-picker");

    await expect(sheet.getByText("Size Chart")).toBeVisible();
    // The price under every chip is the garment's own — it does not vary by
    // size in this catalogue, so printing it invents nothing.
    for (const price of await sheet.locator(".picker-chip-price").allInnerTexts()) {
      expect(price).toBe(money(product.price));
    }
    // The summary row appears only once a size is chosen, as the frames show.
    await expect(page.getByTestId("picker-summary")).toHaveCount(0);
    await sheet.getByRole("button", { name: "32", exact: true }).click();
    const summary = page.getByTestId("picker-summary");
    await expect(summary).toContainText(product.brand.toUpperCase());
    await expect(summary).toContainText(DELIVERY_DAY);
    await expect(summary).toContainText(SHIPPING_ADDRESS.pincode);
    await expect(summary).toContainText(`${product.discountPct}% OFF`);
    await expect(sheet.getByRole("heading", { name: "Size: 32" })).toBeVisible();

    /*
     * The three things `edgecase.md` §11a refuses. Each needs data this
     * catalogue does not hold, and the last two would be invented body and fit
     * measurements on the one screen a fabric-feel pitch cannot afford to be
     * caught inventing on.
     */
    await expect(sheet.getByRole("checkbox")).toHaveCount(0);
    await expect(sheet).not.toContainText("To Fit");
    await expect(sheet).not.toContainText("Chest");
  });

  test("DONE adds to the bag — one tap, not two", async ({ page }) => {
    await page.goto(`/p/${HERO}`);
    await page.getByTestId("add-to-bag").click();
    await page.getByTestId("size-picker").getByRole("button", { name: "32", exact: true }).click();
    await page.getByTestId("picker-cta").click();

    await expect(page.getByTestId("size-picker")).toHaveCount(0);
    await expect(page.getByTestId("pdp-bag-count")).toHaveText("1");
    await expect(page.getByTestId("go-to-bag")).toBeVisible();
  });

  test("the size chosen in the sheet is the size on the page behind it", async ({
    page,
  }) => {
    // One size on this screen, the same rule as one profile behind two cards.
    await page.goto(`/p/${HERO}`);
    await page.getByTestId("buy-now").click();
    await page.getByTestId("size-picker").getByRole("button", { name: "34", exact: true }).click();
    await page.getByTestId("size-picker").locator(".sheet-scrim").click();

    await expect(page.getByTestId("size-picker")).toHaveCount(0);
    await expect(
      page.getByTestId("size-block").getByRole("heading", { name: "Size: 34" }),
    ).toBeVisible();
    await expect(
      page.getByTestId("size-block").locator('.size-chip[data-state="on"]'),
    ).toHaveText("34");
  });

  test("never opens over a question that already has an answer", async ({ page }) => {
    await page.goto(`/p/${HERO}`);
    await page.getByTestId("size-block").getByRole("button", { name: "32", exact: true }).click();
    await page.getByTestId("add-to-bag").click();
    await expect(page.getByTestId("size-picker")).toHaveCount(0);
    await expect(page.getByTestId("pdp-bag-count")).toHaveText("1");
  });

  test("dismissing it adds nothing and selects nothing", async ({ page }) => {
    await page.goto(`/p/${HERO}`);
    await page.getByTestId("add-to-bag").click();
    await page.getByTestId("size-picker").locator(".sheet-scrim").click();

    await expect(page.getByTestId("size-picker")).toHaveCount(0);
    await expect(page.getByTestId("pdp-bag-count")).toHaveCount(0);
    await expect(page.locator('.size-chip[data-state="on"]')).toHaveCount(0);
    await expect(
      page.getByTestId("size-block").getByRole("heading", { name: "Select Size" }),
    ).toBeVisible();
  });

  test("a sold-out size is struck inside the sheet and cannot be chosen", async ({
    page,
  }) => {
    const product = getProduct(HERO)!;
    const sold = product.sizes.find((size) => !size.available)!;
    await page.goto(`/p/${HERO}`);
    await page.getByTestId("add-to-bag").click();

    const chip = page
      .getByTestId("size-picker")
      .getByRole("button", { name: sold.label, exact: true });
    await expect(chip).toBeDisabled();
    await expect(chip).toHaveAttribute("data-state", "off");
    await expect(page.getByTestId("picker-cta")).toBeDisabled();
  });

  test("an out-of-stock garment has no button to open it with", async ({ page }) => {
    await page.goto(`/p/${GONE.id}`);
    await expect(page.getByTestId("pdp-out-of-stock")).toBeVisible();
    await expect(page.getByTestId("add-to-bag")).toHaveCount(0);
    await expect(page.getByTestId("buy-now")).toHaveCount(0);
  });
});

/* ------------------------------------------------------------------ *
 * Buy Now — `reference-capture.md` §27
 * ------------------------------------------------------------------ */

test.describe("E8 · Buy Now buys one garment", () => {
  test("**the bag is untouched** — the regression this file exists for", async ({
    page,
  }) => {
    /*
     * The bug, in one test. A tee is in the bag; Buy Now is tapped on a pair of
     * jeans. Before this path was rebuilt, the jeans were appended to the bag
     * and the order came out carrying both — on a screen the shopper reached by
     * tapping a button that named one garment and one price.
     */
    const tee = getProduct(IN_BAG)!;
    const jeans = getProduct(HERO)!;
    await fillBag(page, IN_BAG, "M");

    await page.locator(`a[href="/p/${HERO}"]`).first().click();
    await page.getByTestId("size-block").getByRole("button", { name: "32", exact: true }).click();
    await page.getByTestId("buy-now").click();

    // One garment on the screen, and its own arithmetic.
    await expect(page.getByTestId("review-order")).toBeVisible();
    await expect(page.getByTestId("review-item")).toHaveCount(1);
    await expect(page.getByTestId("review-item")).toContainText("Size: 32");
    await expect(page.getByTestId("total-amount")).toHaveText(
      money(jeans.price + PLATFORM_FEE),
    );

    await page.getByTestId("review-confirm").click();
    await page.getByTestId("pay").click();
    await expect(page.getByTestId("order")).toBeVisible();

    // One line in the order, and it is the jeans.
    const order = page.getByTestId("order");
    await expect(order).toContainText(jeans.brand);
    await expect(order).not.toContainText(tee.brand);

    // And the tee is still in the bag, exactly where it was left.
    await page.getByTestId("continue-shopping").click();
    await page.getByTestId("tab-bag").click();
    await expect(page.getByTestId("bag")).toContainText(tee.brand);
    await expect(page.getByTestId("bag")).not.toContainText(jeans.brand);
    await expect(page.getByTestId("total-amount")).toHaveText(
      money(tee.price + PLATFORM_FEE),
    );
  });

  test("backing out of Review Order commits nothing and adds nothing", async ({
    page,
  }) => {
    // The old path left the garment silently in the bag on the way out.
    await page.goto(`/p/${HERO}`);
    await page.getByTestId("size-block").getByRole("button", { name: "32", exact: true }).click();
    await page.getByTestId("buy-now").click();
    await expect(page.getByTestId("review-order")).toBeVisible();

    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByTestId("size-block")).toBeVisible();
    await expect(page.getByTestId("pdp-bag-count")).toHaveCount(0);
    await expect(page.getByTestId("add-to-bag")).toBeVisible();
  });

  test("Review Order carries every element of §27, in order", async ({ page }) => {
    await page.goto(`/p/${HERO}`);
    await page.getByTestId("size-block").getByRole("button", { name: "32", exact: true }).click();
    await page.getByTestId("buy-now").click();
    await expect(page.getByTestId("review-order")).toBeVisible();

    const body = await page.locator("body").innerText();
    const order = [
      "Review Order",
      "You're saving",
      "Delivery Details",
      SHIPPING_ADDRESS.name,
      "Change Address",
      "Delivery by",
      "Size: 32",
      "Coupons & Bank Offers",
      "All Offers",
      "Price Details",
      "Total MRP",
      "Discount on MRP",
      "Platform Fee",
      "Total Amount",
      "You're Saving",
      "Choose payment method",
      "Confirm & Pay",
    ];
    let at = -1;
    for (const label of order) {
      const next = body.indexOf(label, at + 1);
      expect(next, `${label} is missing or out of order`).toBeGreaterThan(at);
      at = next;
    }

    // Not a step in Bag · Address · Payment, so it draws no stepper.
    await expect(page.locator(".steps")).toHaveCount(0);
  });

  test("every number on it is one arithmetic", async ({ page }) => {
    const product = getProduct(HERO)!;
    const coupon = couponFor(product.price);
    const saved = product.mrp - product.price;

    await page.goto(`/p/${HERO}`);
    await page.getByTestId("size-block").getByRole("button", { name: "32", exact: true }).click();
    await page.getByTestId("buy-now").click();

    await expect(page.getByTestId("flow-note")).toHaveText(
      `You're saving ${money(saved)}`,
    );
    await expect(page.getByTestId("total-amount")).toHaveText(
      money(product.price + PLATFORM_FEE),
    );
    await expect(page.getByTestId("review-confirm")).toContainText(
      money(product.price + PLATFORM_FEE),
    );

    // Applying the coupon moves the total by exactly the coupon, once — and the
    // header, the card and the button all move together.
    await page.getByTestId("review-apply").click();
    await expect(page.getByTestId("review-coupon-row")).toBeVisible();
    await expect(page.getByTestId("total-amount")).toHaveText(
      money(product.price + PLATFORM_FEE - coupon.amount),
    );
    await expect(page.getByTestId("flow-note")).toHaveText(
      `You're saving ${money(saved + coupon.amount)}`,
    );
    await expect(page.getByTestId("review-confirm")).toContainText(
      money(product.price + PLATFORM_FEE - coupon.amount),
    );

    // The coupon the shopper is offered is one they can actually use.
    expect(coupon.minimum).toBeLessThan(product.price);
  });

  test("Select and Confirm & Pay both reach the payment screen", async ({ page }) => {
    for (const id of ["review-select", "review-confirm"] as const) {
      await page.goto(`/p/${HERO}`);
      await page.getByTestId("size-block").getByRole("button", { name: "32", exact: true }).click();
      await page.getByTestId("buy-now").click();
      await page.getByTestId(id).click();
      await expect(page.getByTestId("payment")).toBeVisible();
      // Paying for one garment, not for the bag.
      await expect(page.getByTestId("pay")).toContainText(
        money(getProduct(HERO)!.price + PLATFORM_FEE),
      );
    }
  });

  test("the profile survives the path — a second door into the wardrobe", async ({
    page,
  }) => {
    /*
     * DEMO-CRITICAL (`edgecase.md` §4.2), reached through Buy Now rather than
     * through the bag. `purchasedFor` is set in one place for both paths so
     * that this cannot be true of one and false of the other.
     */
    await page.goto(`/p/${HERO}`);
    await page.getByTestId("why-size").click();
    await page.getByTestId("size-sheet").getByRole("button", { name: /Aryaan/ }).click();
    await page.getByText("Amma", { exact: true }).click();
    await page.getByTestId("size-sheet").getByRole("button", { name: "Okay, Got it" }).click();

    await page.getByTestId("size-block").getByRole("button", { name: "32", exact: true }).click();
    await page.getByTestId("buy-now").click();
    await page.getByTestId("review-confirm").click();
    await page.getByTestId("pay").click();

    await expect(page.getByTestId("purchased-for")).toContainText("Amma");
  });

  test("the three secondary controls are marks, not dead links", async ({ page }) => {
    // Each leads to a screen this artefact does not build
    // (`architectureplan.md` §5).
    await page.goto(`/p/${HERO}`);
    await page.getByTestId("size-block").getByRole("button", { name: "32", exact: true }).click();
    await page.getByTestId("buy-now").click();

    for (const selector of [".rv-change", ".rv-all-offers", ".rv-know"]) {
      const mark = page.locator(selector);
      await expect(mark).toBeVisible();
      expect(await mark.evaluate((el) => el.tagName)).toBe("SPAN");
      expect(await mark.evaluate((el) => el.closest("a") !== null)).toBe(false);
    }
  });

  test("one delivery date across the PDP, the sheet and Review Order", async ({
    page,
  }) => {
    // `Get it by Tomorrow` and `Delivery by 2 days` on the same garment is the
    // contradiction the COD fee line was removed for (`edgecase.md` §9).
    await page.goto(`/p/${HERO}`);
    await expect(page.locator(".pdp")).toContainText("Get it by Tomorrow");

    await page.getByTestId("add-to-bag").click();
    await page.getByTestId("size-picker").getByRole("button", { name: "32", exact: true }).click();
    await expect(page.getByTestId("picker-summary")).toContainText(
      `Delivery by ${DELIVERY_DAY}`,
    );

    await page.getByTestId("picker-cta").click();
    await page.getByTestId("buy-now").click();
    await expect(page.getByTestId("review-item")).toContainText(
      `Delivery by ${DELIVERY_DAY}`,
    );
  });

  test("a refresh on Review Order lands on home, not on an empty screen", async ({
    page,
  }) => {
    // The session is in memory by design (`lib/store/AppStore.tsx`), so after a
    // reload there is genuinely nothing to review.
    const errors = watchConsole(page);
    await page.goto(`/p/${HERO}`);
    await page.getByTestId("size-block").getByRole("button", { name: "32", exact: true }).click();
    await page.getByTestId("buy-now").click();
    await expect(page.getByTestId("review-order")).toBeVisible();

    await page.reload();
    await expect(page.getByTestId("home")).toBeVisible();
    expect(errors).toEqual([]);
  });
});
