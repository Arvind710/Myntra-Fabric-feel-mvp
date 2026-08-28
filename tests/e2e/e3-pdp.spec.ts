import { expect, test, type Page } from "@playwright/test";
import { BAR_FULL_SCALE } from "../../lib/config";
import { evaluate } from "../../lib/engine";
import { barRows, headline, liveColour } from "../../lib/tier2";
import { ORDERS } from "../../data/orders";
import { PRODUCTS } from "../../data/products";
import { DEFAULT_PROFILE_ID } from "../../data/user";

/**
 * Eval E3 — **the strictest checks in the project** (`evals.md` §6.3).
 *
 * The unit half lives in `tests/unit/tier2.test.ts` and covers the words. This
 * covers the things only a browser can answer: where the widget sits, what the
 * sheet is made of, whether the bars are drawn to the scale they claim, and
 * whether the sentence changes when the anchor does.
 *
 * `HERO` is the demo's first tap and the garment every rehearsal opens on.
 */
const HERO = "jeans-roadster-slim";
/** Myntra publishes no composition for this SKU, so the feature stays silent. */
const ABSTENTION = "jeans-wrangler-relaxed";
/** Aryaan's own jeans, bought twice — the OWNED path. */
const OWNED = "jeans-levis-511";

const PINK = "rgb(255, 62, 108)";

function verdictFor(productId: string, profileId = DEFAULT_PROFILE_ID) {
  return evaluate({
    viewed: PRODUCTS.find((product) => product.id === productId)!,
    orders: ORDERS,
    profileId,
  });
}

async function openSheet(page: Page, productId = HERO) {
  await page.goto(`/p/${productId}`);
  await page.getByTestId("why-this-feel").click();
  await expect(page.getByTestId("tier2")).toBeVisible();
}

/* ------------------------------------------------------------------ *
 * §6.2 — the PDP itself, against the captured order
 * ------------------------------------------------------------------ */

test.describe("E3 · the PDP is the widget list in §21's order", () => {
  test("every widget is present, top to bottom, in the captured order", async ({ page }) => {
    await page.goto(`/p/${HERO}`);
    const body = await page.locator(".pdp").innerText();

    // `reference-capture.md` §21, in the order it captured them — all of it.
    const order = [
      "Search in Myntra",
      "Rising Star",
      "Brand Store",
      "Bank Offer",
      "Colour",
      "Select Size",
      "Add to Bag",
      "Delivery & Services",
      "Pay on Delivery is available",
      "Seller:",
      "Product Details",
      "Genuine",
      "Easy 14 days returns and exchanges",
      "Similar Products",
      "Ratings & Reviews",
      "Style this Look",
      "Styling Ideas from Studio",
      "More Information",
      "Product Code:",
      "Products you may like",
    ];

    let cursor = -1;
    for (const marker of order) {
      const at = body.indexOf(marker, cursor + 1);
      expect(at, `"${marker}" missing or out of order`).toBeGreaterThan(cursor);
      cursor = at;
    }
  });

  test("the three content groups render, verbatim from the listing", async ({ page }) => {
    await page.goto(`/p/${HERO}`);
    const groups = page.getByTestId("content-groups");
    const product = PRODUCTS.find((entry) => entry.id === HERO)!;
    for (const group of product.contentGroups) {
      await expect(groups).toContainText(group.title);
      for (const bullet of group.bullets) await expect(groups).toContainText(bullet);
    }
  });

  test("the size chips carry their three states", async ({ page }) => {
    await page.goto(`/p/${HERO}`);
    // Sold out, struck and not clickable; one low-stock size flagged in orange.
    await expect(page.locator('.size-chip[data-state="off"]').first()).toBeDisabled();
    await expect(page.getByText("1 left")).toBeVisible();

    const chip = page.locator('.size-chip[data-state="free"]').first();
    await chip.click();
    await expect(page.locator('.size-chip[data-state="on"]')).toHaveCount(1);
    await expect(page.getByRole("heading", { name: /^Size: / })).toBeVisible();
  });
});

/* ------------------------------------------------------------------ *
 * §6.3 — the feature's own fidelity
 * ------------------------------------------------------------------ */

test.describe("E3 · Tier 1 sits where the size recommendation sits", () => {
  test("below the chips, in the slot their own verdict card occupies", async ({ page }) => {
    await page.goto(`/p/${HERO}`);

    const placement = await page.evaluate(() => {
      const block = document.querySelector('[data-testid="size-block"]')!;
      const tier1 = document.querySelector('[data-testid="tier1"]')!;
      const heading = block.querySelector("h2")!;
      const chips = block.querySelector(".size-chips")!;
      const after = (a: Node, b: Node) =>
        !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
      return {
        insideSizeBlock: block.contains(tier1),
        afterHeading: after(heading, tier1),
        afterChips: after(chips, tier1),
      };
    });

    // `reference-capture.md` §22 State B — `We Suggest Size XS` sits under the
    // chips, and that is the slot a verdict belongs in. Settled 27 Aug; the
    // planning docs say the slot above and were overruled by the capture.
    expect(placement).toEqual({
      insideSizeBlock: true,
      afterHeading: true,
      afterChips: true,
    });
  });

  test("sits directly under Myntra's own size card, in the same slot", async ({ page }) => {
    /*
     * `reference-capture.md` §23's argument, made structural: two cards, same
     * anatomy, same slot, one wardrobe behind both. Theirs about size, ours
     * about feel. If this ordering ever inverts, the screen stops saying "the
     * paradigm is not new, only the attribute is".
     */
    await page.goto(`/p/${HERO}`);
    const placement = await page.evaluate(() => {
      const block = document.querySelector('[data-testid="size-block"]')!;
      const chips = block.querySelector(".size-chips")!;
      const sizeCard = document.querySelector('[data-testid="size-recommendation"]')!;
      const tier1 = document.querySelector('[data-testid="tier1"]')!;
      const after = (a: Node, b: Node) =>
        !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
      return {
        sizeCardAfterChips: after(chips, sizeCard),
        tier1AfterSizeCard: after(sizeCard, tier1),
      };
    });
    expect(placement).toEqual({ sizeCardAfterChips: true, tier1AfterSizeCard: true });
  });

  test("their size comes from the same wardrobe ours reads", async ({ page }) => {
    // Aryaan bought the Levi's 511 in 32, twice. Both cards are fed by that one
    // order — which is the point worth more than the pixels.
    await page.goto(`/p/${HERO}`);
    await expect(page.getByTestId("size-recommendation")).toContainText(
      "We Suggest Size 32",
    );
  });

  test("their sheet is the short form — no evidence rows, no AI label", async ({
    page,
  }) => {
    // `Docs/ss/123.png`. Myntra ships two size sheets; this is the one that
    // makes no claim it would have to substantiate. The evidence rows and the
    // provenance label belong to the card underneath, which does.
    await page.goto(`/p/${HERO}`);
    await page.getByTestId("why-size").click();
    const sheet = page.getByTestId("size-sheet");
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText("is recommended for you.");
    await expect(sheet).toContainText("We consider fabric, fit, and your past purchases");
    await expect(sheet.getByText("Generated By AI")).toHaveCount(0);
    await expect(sheet.locator(".evidence-row")).toHaveCount(0);
    await expect(sheet.locator(".bar-row")).toHaveCount(0);
    // Theirs still carries the two elements that are theirs.
    await expect(sheet.getByText("Do you find this helpful?")).toBeVisible();
    await expect(sheet.getByRole("button", { name: "Okay, Got it" })).toBeVisible();
  });

  test("one profile, two controls — switching in their sheet moves ours", async ({
    page,
  }) => {
    /*
     * DEMO-CRITICAL (`edgecase.md` §4.2). Two cards on one screen each carry a
     * profile switcher; if they kept separate copies of "who is this for", the
     * page could show a size for Aryaan beside a fabric verdict for Amma. There
     * is one piece of state, and this is what proves it.
     */
    await page.goto(`/p/${HERO}`);
    await page.getByTestId("why-size").click();
    await page.getByTestId("size-sheet").getByRole("button", { name: /Aryaan/ }).click();
    await page.getByText("Amma", { exact: true }).click();
    await page.getByTestId("size-sheet").getByRole("button", { name: "Okay, Got it" }).click();

    const asAmma = verdictFor(HERO, "amma");
    await expect(page.getByTestId("tier1")).toHaveAttribute("data-state", asAmma.state);
    await expect(page.getByTestId("engine-sentence")).toHaveText(headline(asAmma)!);
  });

  test("renders with no size selected — fabric does not vary by size", async ({ page }) => {
    await page.goto(`/p/${HERO}`);
    await expect(page.locator('.size-chip[data-state="on"]')).toHaveCount(0);
    await expect(page.getByTestId("tier1")).toBeVisible();
    await expect(page.getByTestId("engine-sentence")).toHaveText(headline(verdictFor(HERO))!);
  });

  test("wraps to two lines at most, on every garment (`edgecase.md` §6.4)", async ({ page }) => {
    /*
     * > *Tier 1 wraps to a maximum of two lines, then truncates the anchor
     * > phrase, never the verdict.*
     *
     * The rule the full sentence broke on every garment — three lines at 390px
     * and four on an SE. Asserted at the frame width the demo runs at, over the
     * whole catalogue, so a longer brand name in a later phase fails here rather
     * than in the room.
     */
    for (const product of PRODUCTS) {
      const result = evaluate({
        viewed: product,
        orders: ORDERS,
        profileId: DEFAULT_PROFILE_ID,
      });
      if (result.state === "SILENT") continue;
      await page.goto(`/p/${product.id}`);
      const lines = await page.evaluate(() => {
        const el = document.querySelector<HTMLElement>(
          ".tier1-sentence, .tier1-invite-copy",
        )!;
        return Math.round(
          el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight),
        );
      });
      expect(lines, `${product.id}: "${headline(result)}"`).toBeLessThanOrEqual(2);
    }
  });

  test("abstention is absence — no card, no placeholder, no gap", async ({ page }) => {
    // `edgecase.md` §9: silence has to be indistinguishable from restraint,
    // because it *is* restraint. The size block must look like a stock PDP.
    expect(verdictFor(ABSTENTION).state).toBe("SILENT");
    await page.goto(`/p/${ABSTENTION}`);
    await expect(page.getByTestId("size-block")).toBeVisible();
    await expect(page.getByTestId("tier1")).toHaveCount(0);
  });

  test("owning the garment says so, and offers nothing to explain", async ({ page }) => {
    expect(verdictFor(OWNED).state).toBe("OWNED");
    await page.goto(`/p/${OWNED}`);
    await expect(page.getByTestId("tier1")).toHaveAttribute("data-state", "OWNED");
    await expect(page.getByTestId("why-this-feel")).toHaveCount(0);
  });
});

test.describe("E3 · Tier 2 mirrors the explainer sheet element for element", () => {
  test("every element of §23's sheet is present", async ({ page }) => {
    await openSheet(page);
    const sheet = page.getByTestId("tier2");

    await expect(sheet.locator(".sheet-pill")).toBeVisible(); // opening pill
    await expect(page.getByTestId("anchor-switcher")).toBeVisible(); // switcher, top right
    await expect(page.getByTestId("tier2-prose")).toBeVisible(); // prose paragraph
    await expect(page.getByTestId("evidence-rows")).toBeVisible(); // violet icon tiles
    await expect(sheet.getByText("Generated By AI")).toBeVisible();
    await expect(sheet.getByText("Do you find this helpful?")).toBeVisible();
    await expect(sheet.getByRole("button", { name: "Okay, Got it" })).toBeVisible();

    // Each evidence row carries a tile with a glyph in it, as theirs do.
    const tiles = sheet.locator(".evidence-tile svg");
    expect(await tiles.count()).toBeGreaterThan(0);
  });

  test("the switcher is top-right of the sheet, beside the opening line", async ({ page }) => {
    await openSheet(page);
    const chip = await page.getByTestId("anchor-switcher").boundingBox();
    const lede = await page.locator(".sheet-lede").boundingBox();
    expect(chip!.x).toBeGreaterThan(lede!.x + lede!.width - 1);
    expect(Math.abs(chip!.y - lede!.y)).toBeLessThan(24);
  });

  test("the dismiss is pink and full width, and it is the only pink in there", async ({
    page,
  }) => {
    // `evals.md` §6.1 — pink is commerce, violet is intelligence. Dismissing is
    // a commerce control and it is pink on their sheet; nothing else may be.
    await openSheet(page);

    const dismiss = page.getByRole("button", { name: "Okay, Got it" });
    await expect(dismiss).toHaveCSS("background-color", PINK);
    const box = await dismiss.boundingBox();
    const sheetBox = await page.locator(".sheet").boundingBox();
    expect(sheetBox!.width - box!.width).toBeLessThan(40);

    const strays = await page.evaluate((pink) => {
      const found: string[] = [];
      const root = document.querySelector('[data-testid="tier2"]')!;
      for (const el of root.querySelectorAll<HTMLElement>("*")) {
        if (el.closest(".sheet-dismiss")) continue;
        const style = getComputedStyle(el);
        for (const property of ["color", "backgroundColor", "borderTopColor"] as const) {
          if (style[property] === pink) found.push(`${el.className}:${property}`);
        }
      }
      return found;
    }, PINK);
    expect(strays).toEqual([]);
  });
});

test.describe("E3 · the diverging bars", () => {
  test("zero is the owned garment, named", async ({ page }) => {
    await openSheet(page);
    const anchor = verdictFor(HERO).anchor!;
    await expect(page.getByTestId("diverging-bars")).toContainText("Zero is your");
    await expect(page.getByTestId("diverging-bars")).toContainText(
      anchor.product.brand.split(" ")[0],
    );
  });

  test("never a radar — the chart is rows, not a polygon", async ({ page }) => {
    // A radar needs a polygon or a path. There is neither, on any garment the
    // catalogue can reach.
    for (const product of PRODUCTS) {
      const result = evaluate({
        viewed: product,
        orders: ORDERS,
        profileId: DEFAULT_PROFILE_ID,
      });
      if (!result.state.startsWith("VERDICT_")) continue;

      await page.goto(`/p/${product.id}`);
      await page.getByTestId("why-this-feel").click();
      const chart = page.getByTestId("diverging-bars");
      const expected = barRows(result).length + (liveColour(result) ? 1 : 0);

      if (expected === 0) {
        // A near-identical pair clears no axis. The chart is not empty — it is
        // *absent*, and the prose carries the finding instead. An empty
        // bordered card would be the broken card `evals.md` §7.2 forbids.
        await expect(chart, product.id).toHaveCount(0);
        await expect(page.locator(".sheet-chart"), product.id).toHaveCount(0);
        await expect(page.getByTestId("tier2-prose")).toContainText("almost identical");
        continue;
      }

      await expect(chart, product.id).toBeVisible();
      expect(await chart.locator("svg, polygon, canvas").count(), product.id).toBe(0);
      expect(await chart.locator(".bar-row").count(), product.id).toBe(expected);
      expect(expected, product.id).toBeLessThanOrEqual(3);
    }
  });

  test("bar length comes from the delta, not from what is beside it", async ({ page }) => {
    /*
     * The rendered half of "never normalised" (`context.md` §2.1). The engine
     * says how far from centre each bar should reach; the browser is asked what
     * it actually drew. A normalised chart would stretch the largest bar to the
     * end of the track and fail this on every row but one.
     */
    await openSheet(page);
    const rows = barRows(verdictFor(HERO));
    for (const row of rows) {
      const fill = page.locator(`.bar-row[data-axis="${row.axis}"] .bar-fill`);
      const track = page.locator(`.bar-row[data-axis="${row.axis}"] .bar-track`);
      const fillBox = await fill.boundingBox();
      const trackBox = await track.boundingBox();
      const drawn = fillBox!.width / (trackBox!.width / 2);
      expect(drawn, row.axis).toBeCloseTo(row.fraction, 1);
      expect(row.fraction).toBeLessThanOrEqual(1);
    }
    expect(rows[0].fraction).not.toBe(1); // nothing has been stretched to fit
    expect(BAR_FULL_SCALE).toBeGreaterThan(1);
  });

  test("a colour swatch never appears without its tone words", async ({ page }) => {
    // `edgecase.md` §11, DEMO-CRITICAL — the words are what survives a projector.
    const colourway = PRODUCTS.find((product) => product.demoRole === "colour-critical")!;
    await openSheet(page, colourway.id);
    const row = page.locator('.bar-row[data-axis="colour"]');
    await expect(row).toBeVisible();
    await expect(row.locator(".swatch-chip")).toHaveCount(2);
    const words = await row.locator(".bar-claim").innerText();
    expect(words.trim().length).toBeGreaterThan(3);
  });
});

/* ------------------------------------------------------------------ *
 * `edgecase.md` §5 — the stale sentence, the likeliest defect there is
 * ------------------------------------------------------------------ */

test.describe("E3 · switching the anchor regenerates the sentence in place", () => {
  test("the sheet stays open and the words change", async ({ page }) => {
    await openSheet(page);
    const before = verdictFor(HERO);
    const stale = before.candidates.find((candidate) => candidate.beyondHorizon)!;

    await expect(page.locator(".sheet-lede")).toContainText(before.anchor!.product.brand);

    await page.getByTestId("anchor-switcher").click();
    await page.getByTestId("switcher-menu").getByText(stale.label).click();

    // Still open — the switch happens inside the sheet, not by navigating away.
    await expect(page.getByTestId("tier2")).toBeVisible();
    await expect(page.locator(".sheet-lede")).toContainText(stale.product.brand);
    await expect(page.getByTestId("anchor-switcher")).toContainText(
      stale.product.brand.split(" ")[0],
    );

    // And Tier 1 behind the sheet agrees — there is only one copy of the verdict.
    await page.getByRole("button", { name: "Okay, Got it" }).click();
    await expect(page.getByTestId("engine-sentence")).toContainText(stale.product.brand);
  });

  test("switching profile re-answers, and never leaks a wardrobe across", async ({ page }) => {
    // The DEMO-CRITICAL one (`edgecase.md` §4.2). Amma owns a kurta and nothing
    // else, so the same jeans that compare for Aryaan must invite for her.
    await openSheet(page);
    await page.getByTestId("anchor-switcher").click();
    await page.getByTestId("switcher-menu").getByText("Amma", { exact: true }).click();

    const asAmma = verdictFor(HERO, "amma");
    expect(asAmma.state).toBe("INVITE_NO_TYPE");
    await page.getByRole("button", { name: "Okay, Got it" }).click();
    await expect(page.getByTestId("tier1")).toHaveAttribute("data-state", "INVITE_NO_TYPE");
    await expect(page.getByTestId("engine-sentence")).toHaveText(headline(asAmma)!);
  });
});

/* ------------------------------------------------------------------ *
 * `evals.md` §7.2 — the feature fails as absence
 * ------------------------------------------------------------------ */

test.describe("E3 · a thrown error leaves a clean Myntra PDP", () => {
  test("the widget disappears and nothing else does", async ({ page }) => {
    const uncaught: string[] = [];
    const handled: string[] = [];
    page.on("pageerror", (error) => uncaught.push(String(error)));
    page.on("console", (message) => {
      if (message.text().includes("[feels-like]")) handled.push(message.text());
    });

    const response = await page.goto(`/p/${HERO}?error=1`);

    // **The route still serves.** A throw inside the feature must never reach
    // the status code — that is a 500 in front of the room, not an absent
    // widget.
    expect(response?.status()).toBe(200);

    await expect(page.getByTestId("tier1")).toHaveCount(0);
    await expect(page.getByTestId("size-block")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Select Size" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add to Bag" })).toBeVisible();
    await expect(page.getByTestId("content-groups")).toBeVisible();

    // Caught, not escaped. React logs a caught error itself, which is why this
    // asserts on the boundary's own line rather than on console silence.
    expect(uncaught).toEqual([]);
    expect(handled.join(" ")).toContain("declined to render");
  });

  test("a clean page raises nothing at all", async ({ page }) => {
    // The other half of the claim: the quiet path is genuinely quiet, so a
    // console error anywhere in P4's route crawl will mean something.
    const noise: string[] = [];
    page.on("pageerror", (error) => noise.push(String(error)));
    page.on("console", (message) => {
      if (message.type() === "error") noise.push(message.text());
    });
    await page.goto(`/p/${HERO}`);
    await page.getByTestId("why-this-feel").click();
    await expect(page.getByTestId("tier2")).toBeVisible();
    expect(noise).toEqual([]);
  });
});
