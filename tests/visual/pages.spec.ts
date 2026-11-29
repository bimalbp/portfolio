import type { Locator, Page } from "@playwright/test";
import { expect, login, setTheme, test } from "../helpers";

// Visual regression: full-page screenshots compared with the committed baselines in
// tests/visual/pages.spec.ts-snapshots/. Update baselines on purpose with:
//   npm run test:visual:update
// Anything time-dependent (calendar days, copyright year) is masked.

const THEMES = ["cozy", "editorial", "modern", "terminal"] as const;

async function settle(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState("networkidle");
}

const dynamicMasks = (page: Page): Locator[] => [page.locator(".site-footer .row > span").first()];

async function snap(page: Page, name: string, extraMasks: Locator[] = []) {
  await settle(page);
  await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true, mask: [...dynamicMasks(page), ...extraMasks] });
}

test.describe("pages (cozy, light)", () => {
  test.beforeEach(async ({ page }) => setTheme(page, "cozy", "light"));

  test("home", async ({ page }) => {
    await page.goto("/");
    await snap(page, "home");
  });
  test("hire me", async ({ page }) => {
    await page.goto("/hire-me");
    await snap(page, "hire-me");
  });
  test("ramblings list", async ({ page }) => {
    await page.goto("/ramblings");
    await snap(page, "ramblings");
  });
  test("ramblings post", async ({ page }) => {
    await page.goto("/ramblings/first-post");
    await snap(page, "post");
  });
  test("pics grid", async ({ page }) => {
    await page.goto("/pics");
    await snap(page, "pics-grid");
  });
  test("pics slideshow", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("pics-view", "carousel"));
    await page.goto("/pics");
    await snap(page, "pics-slideshow");
  });
  test("pics lightbox", async ({ page }) => {
    await page.goto("/pics");
    await page.getByRole("button", { name: "View Coral larger" }).click();
    await settle(page);
    await expect(page).toHaveScreenshot("pics-lightbox.png");
  });
  test("contact", async ({ page }) => {
    await page.goto("/contact");
    await snap(page, "contact");
  });
  test("book (dates masked)", async ({ page }) => {
    await page.goto("/book");
    await page.locator(".slot").first().waitFor();
    await snap(page, "book", [page.locator(".week-nav"), page.locator(".days")]);
  });
  test("theme menu open", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Appearance settings" }).click();
    await settle(page);
    await expect(page).toHaveScreenshot("theme-menu.png", { mask: dynamicMasks(page) });
  });
  test("admin login", async ({ page }) => {
    await page.goto("/admin/login");
    await snap(page, "admin-login");
  });
  test("admin resume editor", async ({ page }) => {
    await login(page);
    await page.goto("/admin/resume");
    await snap(page, "admin-resume");
  });
});

test.describe("every theme in light and dark", () => {
  for (const theme of THEMES) {
    for (const mode of ["light", "dark"] as const) {
      test(`${theme} ${mode}`, async ({ page }) => {
        await setTheme(page, theme, mode);
        await page.goto("/hire-me");
        await snap(page, `theme-${theme}-${mode}`);
      });
    }
  }
});
