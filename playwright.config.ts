import { defineConfig, devices } from "@playwright/test";

/**
 * E2E evals run against the production build, not the dev server, because what
 * is being asserted is what Vercel serves (`implementationplan.md` §3).
 */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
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
