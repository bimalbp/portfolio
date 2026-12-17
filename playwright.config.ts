import { randomBytes, scryptSync } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";

// Tests run against a production build on port 3100 with its own data folder (.data-e2e)
// and build folder (.next-e2e), so they never touch your dev server or local content.
// Emails are printed to the console (no SES), and the chat is mocked in tests (no API cost).

export const E2E_PASSWORD = "e2e-password";
/** Signs share links (/r/<token>); exported so tests can mint expired or tampered tokens. */
export const E2E_LINK_SECRET = "e2e-link-signing-secret-e2e-link-signing-secret";
const salt = randomBytes(16).toString("hex");
const hash = `scrypt:${salt}:${scryptSync(E2E_PASSWORD, salt, 64).toString("hex")}`;
const PORT = 3100;

export default defineConfig({
  testDir: "./tests",
  globalSetup: "./tests/global-setup.ts",
  fullyParallel: false, // tests share one seeded data file
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  timeout: 60_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  expect: {
    toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: "disabled", caret: "hide" },
  },
  projects: [
    { name: "e2e-desktop", testDir: "./tests/e2e", use: { ...devices["Desktop Chrome"] } },
    { name: "e2e-mobile", testDir: "./tests/e2e", use: { ...devices["Pixel 7"] } },
    { name: "visual-desktop", testDir: "./tests/visual", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
    { name: "visual-mobile", testDir: "./tests/visual", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npx next build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 240_000,
    reuseExistingServer: false,
    env: {
      NEXT_DIST_DIR: ".next-e2e",
      DATA_DIR: ".data-e2e",
      ADMIN_PASSWORD_HASH: hash,
      SESSION_SECRET: "e2e-session-secret-e2e-session-secret",
      LINK_SIGNING_SECRET: E2E_LINK_SECRET,
      ANTHROPIC_API_KEY: "sk-ant-e2e-placeholder-never-called",
      DISABLE_RATE_LIMIT: "1",
      TZ: "UTC",
    },
  },
});
