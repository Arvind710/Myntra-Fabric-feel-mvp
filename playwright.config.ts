import { defineConfig, devices } from "@playwright/test";

/**
 * E2E evals run against the production build, not the dev server, because what
 * is being asserted is what Vercel serves (`implementationplan.md` §3).
 */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  /*
   * 60s, not Playwright's 30 — raised at P5, and for a real reason rather than
   * to quiet a flake. `next start` optimises images on demand, and P5 tripled
   * the image traffic in this suite: a wishlist grid, an order list with a
   * carousel and thumbnails, a listing grid per category and a search grid. Four
   * workers hitting that optimiser at once make a single `page.goto` on an
   * image-heavy PDP take longer than 30s while the cache is cold, which surfaced
   * as a different test failing on each run and none failing on its own.
   */
  timeout: 60_000,
  /*
   * Two workers, not the machine's core count. The bottleneck is `next start`'s
   * on-demand image optimiser, and the home feed alone asks it for sixty cards;
   * four workers doing that at once queued the resize jobs deep enough that a
   * `page.goto` waiting on `load` outran even the raised timeout. Measured
   * warm, a single optimised image comes back in ~0.2s and the home HTML in
   * 0.04s — the suite is not slow, it was contending with itself.
   */
  workers: process.env.CI ? 1 : 2,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "line" : [["list"]],
  use: {
    baseURL: process.env.EVAL_BASE_URL ?? "http://127.0.0.1:3100",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: process.env.EVAL_BASE_URL
    ? undefined
    : {
        command: "npm run build && npx next start --port 3100",
        url: "http://127.0.0.1:3100",
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },
});
