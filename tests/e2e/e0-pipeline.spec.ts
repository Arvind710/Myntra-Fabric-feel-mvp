import { expect, test } from "@playwright/test";
import { COLOUR_TOKENS, VERIFIED_PALETTE } from "../../lib/tokens";
import { QR_URL } from "../../components/shell/qr-code";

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
  /*
   * These two used to run against `/_specimen`, a dev-only page that rendered
   * every token and both type weights. P7 deletes it (`implementationplan.md`
   * §10), so they run against `/` instead — which is the stronger claim anyway:
   * a token that parses, and even renders on a proof surface, can still fail to
   * reach a real screen.
   */
  test("every colour token resolves, and verified ones match the palette", async ({
    page,
  }) => {
    await page.goto("/");

    const resolved = await page.evaluate((names: string[]) => {
      const style = getComputedStyle(document.documentElement);
      const out: Record<string, string> = {};
      for (const name of names) {
        out[name] = style.getPropertyValue(`--${name}`).trim();
      }
      return out;
    }, COLOUR_TOKENS.map((token) => token.name));

    for (const token of COLOUR_TOKENS) {
      const value = resolved[token.name];

      expect(value, `--${token.name} did not resolve`).not.toBe("");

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
    await page.goto("/");

    const stack = await page.evaluate(
      () => getComputedStyle(document.body).fontFamily,
    );
    expect(stack).toContain("Figtree");
    expect(stack).toContain("-apple-system");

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
    // synthesised. The specimen used to carry two samples for this; the test
    // now builds its own, off-screen and inheriting the body's type, and takes
    // it away again — a probe belongs to the eval, not to the artefact.
    const [regular, bold] = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.cssText =
        "position:absolute;left:-9999px;top:0;white-space:nowrap;font-size:16px";
      const sample = (weight: number) => {
        const span = document.createElement("span");
        span.style.fontWeight = String(weight);
        span.textContent = "Feels Like — heavier than your Roadster jeans";
        probe.appendChild(span);
        return span;
      };
      const light = sample(400);
      const heavy = sample(700);
      document.body.appendChild(probe);
      const widths: [number, number] = [
        light.getBoundingClientRect().width,
        heavy.getBoundingClientRect().width,
      ];
      probe.remove();
      return widths;
    });
    expect(bold).toBeGreaterThan(regular);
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

test.describe("E0 · the QR handoff", () => {
  /*
   * `architectureplan.md` §12, settled at P7. It is on the ground beside the
   * frame, not inside it, so none of this touches Myntra's own fidelity — but
   * it is a live control, and §5 does not allow a control that only looks live.
   */
  const DESKTOP = { width: 1440, height: 900 };

  test("closed by default, and it says what it is before it shows a code", async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/");

    const toggle = page.getByTestId("qr-toggle");
    await expect(toggle).toBeVisible();
    await expect(toggle).toContainText("Open on your phone");
    await expect(page.getByTestId("qr-card")).toHaveCount(0);

    await toggle.click();
    await expect(page.getByTestId("qr-card")).toBeVisible();
    await expect(toggle).toContainText("Hide");

    await toggle.click();
    await expect(page.getByTestId("qr-card")).toHaveCount(0);
  });

  test("the code is the production URL, drawn on-palette", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/");
    await page.getByTestId("qr-toggle").click();

    // The URL is printed under the code, so a reader who cannot scan can type
    // it — and so this eval can check the two against each other.
    await expect(page.getByTestId("qr-card")).toContainText(
      QR_URL.replace(/^https:\/\//, ""),
    );

    const code = page.getByTestId("qr-code");
    // 37 modules — 29 of code, 4 of quiet zone each side — at 4px each, so
    // every module is a whole number of pixels wide.
    const box = (await code.boundingBox())!;
    expect(box.width).toBe(148);
    expect(box.height).toBe(148);
    expect(await code.getAttribute("viewBox")).toBe("-4 -4 37 37");

    // Near-black from the grey ramp, not pure black. Verified to decode at this
    // value when it was generated (components/shell/qr-code.ts).
    const colour = await code.evaluate((el) => getComputedStyle(el).color);
    expect(toHex(colour)).toBe("#0b021c");
  });

  test("absent on a phone, where it would be pointing at itself", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.getByTestId("qr-toggle")).toBeHidden();
  });

  test("absent from the rotation refusal, which has one thing to say", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 844, height: 390 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByTestId("rotate-prompt")).toBeVisible();
    await expect(page.getByTestId("qr-toggle")).toBeHidden();
    await context.close();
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

  test("the instrument is unreachable by tapping", async ({ page }) => {
    // `?debug=1` is P7's last dev surface, now that `/_specimen` is deleted
    // (`implementationplan.md` §10). It is typed, never tapped: the overlay's
    // own anchor-switch links exist only once it is already open, so a PDP
    // rendered normally must carry nothing that leads into it.
    for (const route of ["/", "/p/jeans-roadster-slim"]) {
      await page.goto(route);
      expect(
        await page.locator('a[href*="debug"]').count(),
        `${route} links into the debug overlay`,
      ).toBe(0);
      await expect(page.getByTestId("debug-overlay")).toHaveCount(0);
    }
  });
});
