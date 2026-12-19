import { createHmac } from "node:crypto";
import { type Page, test as base, expect } from "@playwright/test";
import { E2E_LINK_SECRET, E2E_PASSWORD } from "../playwright.config";
import { seed } from "./global-setup";

/** Use this `test` everywhere: it resets the seeded data before each test. */
export const test = base.extend<{ freshData: void }>({
  freshData: [
    async ({}, use) => {
      seed();
      await use();
    },
    { auto: true },
  ],
});
export { expect };

export async function login(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Password").fill(E2E_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

/** Clicks a top-level nav link, opening the mobile menu first when needed. */
export async function navTo(page: Page, label: string) {
  const toggle = page.getByRole("button", { name: "Open menu" });
  if (await toggle.isVisible()) await toggle.click();
  await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: label, exact: true }).first().click();
}

/** Fixed theme and mode so results don't depend on the OS setting. */
export async function setTheme(page: Page, theme: string, mode: "light" | "dark") {
  await page.addInitScript(
    ([t, m]) => {
      localStorage.setItem("theme", t);
      localStorage.setItem("mode", m);
    },
    [theme, mode],
  );
}

/**
 * Mints a share-link token the way src/lib/links.ts does (HMAC over {l, t, e}), signed with
 * the e2e secret. Lets tests build tokens for seeded links, including expired ones.
 */
export function linkToken(link: { id: string; tier: string; expiresAt: string }, secret = E2E_LINK_SECRET) {
  const payload = Buffer.from(JSON.stringify({ l: link.id, t: link.tier, e: Math.floor(Date.parse(link.expiresAt) / 1000) })).toString("base64url");
  return `${payload}.${createHmac("sha256", secret).update(payload).digest("base64url")}`;
}
