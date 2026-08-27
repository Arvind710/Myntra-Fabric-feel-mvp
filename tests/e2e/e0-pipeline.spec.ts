import { expect, test } from "@playwright/test";
import { COLOUR_TOKENS, VERIFIED_PALETTE } from "../../lib/tokens";

/**
 * Eval E0 — pipeline and tokens (`implementationplan.md` §3).
 *
 * The runtime half of E0. The unit test proves the stylesheet is right; this
 * proves the browser agrees, which is a different claim — a token can parse and
 * still not reach the page.
 */

/** `rgb(62, 65, 82)` → `#3e4152`. Playwright reports resolved colours this way. */
function toHex(value: string): string {
  const match = value.match(/rgba?\(([^)]+)\)/);
  if (!match) return value.trim().toLowerCase();
  const [r, g, b] = match[1].split(",").map((n) => Number(n.trim()));
  return `#${[r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

/**
 * The production build minifies the stylesheet, so a token authored as
 * `#ffffff` reaches the browser as `#fff` and `rgba(0, 0, 0, 0.5)` as
 * `#00000080`. Comparing spellings would be comparing the minifier's taste, so
 * both sides are parsed to channels and compared as colours.
 */
function parseColour(value: string): [number, number, number, number] | null {
  const v = value.trim().toLowerCase().replace(/\s+/g, "");

  const hex = v.match(/^#([0-9a-f]{3,8})$/);
  if (hex) {
    const d = hex[1];
    const expand = (s: string) => (s.length === 1 ? s + s : s);
    const parts =
      d.length <= 4
        ? d.split("").map(expand)
        : (d.match(/../g) as string[]);
    const [r, g, b, a = "ff"] = parts;
    return [parseInt(r, 16), parseInt(g, 16), parseInt(b, 16), parseInt(a, 16) / 255];
  }

  const fn = v.match(/^rgba?\(([^)]+)\)$/);
  if (fn) {
    const parts = fn[1].split(/[,/]/).map((n) => Number(n));
    if (parts.some(Number.isNaN)) return null;
    const [r, g, b, a = 1] = parts;
    return [r, g, b, a];
  }

  return null;
}

/** Channels must match exactly; alpha within one 8-bit step of rounding. */
function sameColour(a: string, b: string): boolean {
  const left = parseColour(a);
  const right = parseColour(b);
  if (!left || !right) return false;
  return (
    left[0] === right[0] &&
    left[1] === right[1] &&
    left[2] === right[2] &&
    Math.abs(left[3] - right[3]) <= 1 / 255
  );
}

test.describe("E0 · tokens reach the browser", () => {
  test("every colour token resolves, and verified ones match the palette", async ({
    page,
  }) => {
    await page.goto("/_specimen");
    await expect(page.getByRole("heading", { name: "Token specimen" })).toBeVisible();

    for (const token of COLOUR_TOKENS) {
      const value = (
        await page.getByTestId(`value-${token.name}`).innerText()
      ).trim();

      expect(value, `--${token.name} did not resolve`).not.toBe("");
      expect(value, `--${token.name} did not resolve`).not.toBe("—");

      if (token.provenance === "verified") {
        expect(
          VERIFIED_PALETTE.some((known) => sameColour(known, value)),
          `--${token.name} resolved to ${value}, which is not in the verified palette`,
        ).toBe(true);
      }
    }
  });

  test("Figtree loads in both weights with Myntra's fallback stack", async ({
    page,
  }) => {
    await page.goto("/_specimen");

    // `toContainText` rather than a bare `innerText`, because the specimen
    // writes the resolved stack into the DOM from an effect — reading it the
    // instant `goto` returns caught an empty span on roughly one run in three.
    // A flaky eval is worse than no eval: it teaches you to re-run the suite.
    const stack = page.getByTestId("resolved-font-family");
    await expect(stack).toContainText("Figtree");
    await expect(stack).toContainText("-apple-system");

    // `document.fonts` is the only honest check that the faces actually loaded,
    // rather than the family name merely being declared. Wait for the font set
    // to settle first — checking mid-load reports a face as missing when it is
    // merely still arriving, which is a flaky eval rather than a real one.
    await page.evaluate(() => document.fonts.ready);
    for (const weight of [400, 700]) {
      await expect
        .poll(
          () =>
            page.evaluate(
              (w) => document.fonts.check(`${w} 16px Figtree`),
              weight,
            ),
          { message: `Figtree ${weight} did not load` },
        )
        .toBe(true);
    }

    // Both weights must set at different widths, or the Bold face is being
    // synthesised. Measured on the inline sample — the paragraph is a block and
    // would report the container width in both cases.
    const regular = await page
      .getByTestId("type-regular")
      .locator("[data-sample]")
      .boundingBox();
    const bold = await page
      .getByTestId("type-bold")
      .locator("[data-sample]")
      .boundingBox();
    expect(regular).not.toBeNull();
    expect(bold).not.toBeNull();
    expect(bold!.width).toBeGreaterThan(regular!.width);
  });

  test("the page paints Myntra's own colours, not the browser's", async ({
    page,
  }) => {
    await page.goto("/");
    const body = await page
      .locator("body")
      .evaluate((el) => getComputedStyle(el).color);
    expect(toHex(body)).toBe("#3e4152");
  });
});

test.describe("E0 · device frame", () => {
  // `architectureplan.md` §12 — full-bleed under 640px, a 390×844 frame above.
  const viewports = [
    { width: 375, height: 812, label: "SE-class", framed: false },
    { width: 390, height: 844, label: "Pro-class", framed: false },
    { width: 768, height: 1024, label: "tablet", framed: true },
    { width: 1440, height: 900, label: "desktop", framed: true },
  ];

  for (const viewport of viewports) {
    test(`renders correctly at ${viewport.width}px (${viewport.label})`, async ({
      page,
    }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });
      await page.goto("/");

      const frame = page.getByTestId("device-frame");
      const box = await frame.boundingBox();
      expect(box).not.toBeNull();

      if (viewport.framed) {
        expect(box!.width).toBe(390);
        expect(box!.height).toBeLessThanOrEqual(844);
        // Centred on the ground, within a pixel of rounding.
        const centre = box!.x + box!.width / 2;
        expect(Math.abs(centre - viewport.width / 2)).toBeLessThan(1.5);
      } else {
        expect(box!.width).toBe(viewport.width);
        expect(box!.x).toBe(0);
      }

      // No horizontal scroll at any width — the commonest fidelity tell.
      const overflows = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflows).toBe(false);
    });
  }
});

test.describe("E0 · rotation is refused, not reflowed", () => {
  // `edgecase.md` §9. Myntra's app is portrait-locked, as every shopping app is,
  // so there is no landscape layout to hold — there is a refusal to render one.
  // A web page cannot lock orientation, so this is the honest equivalent.

  /** Emulates a touch device: coarse pointer, no hover. */
  const phone = { hasTouch: true, isMobile: true };

  test("a phone held sideways asks to be rotated back", async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 844, height: 390 },
      ...phone,
    });
    const page = await context.newPage();
    await page.goto("/");

    await expect(page.getByTestId("rotate-prompt")).toBeVisible();
    await expect(page.getByTestId("device-frame")).toBeHidden();

    // The failure this replaces: a 390×844 frame crammed into 390px of height.
    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflows).toBe(false);
    await context.close();
  });

  test("the same phone upright shows the app, not the prompt", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      ...phone,
    });
    const page = await context.newPage();
    await page.goto("/");

    await expect(page.getByTestId("device-frame")).toBeVisible();
    await expect(page.getByTestId("rotate-prompt")).toBeHidden();
    await context.close();
  });

  test("a tablet on its side keeps the frame — it has the height for it", async ({
    browser,
  }) => {
    // The prompt is scoped to phones, not to landscape generally. A coarse
    // pointer alone would wrongly catch this.
    const context = await browser.newContext({
      viewport: { width: 1024, height: 768 },
      ...phone,
    });
    const page = await context.newPage();
    await page.goto("/");

    await expect(page.getByTestId("device-frame")).toBeVisible();
    await expect(page.getByTestId("rotate-prompt")).toBeHidden();
    await context.close();
  });

  test("a laptop is unaffected — landscape is its normal state", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(page.getByTestId("device-frame")).toBeVisible();
    await expect(page.getByTestId("rotate-prompt")).toBeHidden();
  });
});

test.describe("E0 · the guards", () => {
  test("robots.txt disallows everything", async ({ request }) => {
    const response = await request.get("/robots.txt");
    expect(response.status()).toBe(200);
    const body = await response.text();
    expect(body).toContain("User-agent: *");
    expect(body).toContain("Disallow: /");
  });

  test("the page carries a noindex meta", async ({ page }) => {
    await page.goto("/");
    const robots = await page
      .locator('meta[name="robots"]')
      .getAttribute("content");
    expect(robots).toContain("noindex");
  });

  test("nothing links to the specimen", async ({ page }) => {
    // Dev-only means unreachable by tapping, not merely unlisted.
    await page.goto("/");
    const links = await page.locator('a[href*="_specimen"]').count();
    expect(links).toBe(0);
  });
});
