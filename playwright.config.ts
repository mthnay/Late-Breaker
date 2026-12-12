import { defineConfig, devices } from "@playwright/test";

/*
 * Smoke tests against a built site: `npm run build` first, then `npm run test:e2e`.
 * The site is started on port 3100 unless E2E_BASE_URL points at a running one.
 * Admin tests need E2E_ADMIN_USER and E2E_ADMIN_PASSWORD (an existing admin account).
 */
const PORT = 3100;
const external = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: external ?? `http://localhost:${PORT}`,
    trace: "off",
    // A normal browser user agent: the page view counter ignores "HeadlessChrome".
    userAgent: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], userAgent: undefined } },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /public\.spec\.ts/ },
  ],
  webServer: external
    ? undefined
    : { command: "npm start", url: `http://localhost:${PORT}/tr`, reuseExistingServer: !process.env.CI, timeout: 60_000, env: { PORT: String(PORT) } },
});
