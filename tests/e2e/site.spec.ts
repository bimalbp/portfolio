import { expect, navTo, test } from "../helpers";

test("every page loads from the nav", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Bimal Paul" })).toBeVisible();
  for (const [label, heading, url] of [
    ["Hire me", "Bimal Paul", "/hire-me"],
    ["Ramblings", "Ramblings", "/ramblings"],
    ["Pics", "Cute pics", "/pics"],
    ["Book time", "Book time with me", "/book"],
    ["Contact", "Contact me", "/contact"],
  ]) {
    await navTo(page, label);
    await expect(page).toHaveURL(url);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  }
});

test("theme and mode switch, and persist across pages", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Appearance settings" }).click();
  await page.getByRole("button", { name: /Dark/ }).click();
  await page.getByRole("button", { name: /Terminal/ }).click();
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-theme", "terminal");
  await expect(html).toHaveAttribute("data-mode", "dark");
  expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toContain("JetBrains");
  await page.goto("/ramblings");
  await expect(html).toHaveAttribute("data-theme", "terminal");
  await expect(html).toHaveAttribute("data-mode", "dark");
});

test("ramblings: published posts show, drafts don't", async ({ page }) => {
  await page.goto("/ramblings");
  await expect(page.getByText("First post")).toBeVisible();
  await expect(page.getByText("Secret draft")).toHaveCount(0);
  await page.getByText("First post").click();
  await expect(page.getByRole("heading", { name: "First post" })).toBeVisible();
  expect((await page.goto("/ramblings/draft-post"))?.status()).toBe(404);
});

test("pics: grid, slideshow, lightbox and download", async ({ page }) => {
  await page.goto("/pics");
  const cards = page.locator(".pic-card img");
  await expect(cards).toHaveCount(4);
  // Equal-size cards regardless of the photos' shapes.
  const boxes = await cards.evaluateAll((els) => els.map((e) => [Math.round(e.clientWidth), Math.round(e.clientHeight)]));
  for (const [w, h] of boxes) expect([w, h]).toEqual(boxes[0]);
  expect(boxes[0][0]).toBe(boxes[0][1]);

  // Download serves the file as an attachment.
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download Teal lake" }).click()]);
  expect(download.suggestedFilename()).toBe("teal-lake.png");

  // Lightbox opens on the clicked photo; Escape closes.
  await page.getByRole("button", { name: "View Coral larger" }).click();
  const viewer = page.getByRole("dialog", { name: "Photo viewer" });
  await expect(viewer.getByText("3 / 4")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);

  // Slideshow: arrow key and buttons move; choice is remembered.
  await page.getByRole("button", { name: /Slideshow/ }).click();
  await expect(page.getByText("1 / 4")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByText("2 / 4")).toBeVisible();
  await page.getByRole("button", { name: "Show photo 4" }).click();
  await expect(page.getByText("4 / 4")).toBeVisible();
  await page.reload();
  await expect(page.locator(".carousel")).toBeVisible();
});

test("contact form sends and validates", async ({ page }) => {
  await page.goto("/contact");
  await page.getByLabel("Name *").fill("Jane Recruiter");
  await page.getByLabel("Email *").fill("jane@example.com");
  await page.getByLabel("Company").fill("Acme");
  await page.getByLabel("Message *").fill("We'd love to talk about a role.");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Thanks, message sent!")).toBeVisible();

  const res = await page.request.post("/api/contact", { data: { name: "x", email: "not-an-email", message: "hello" } });
  expect(res.status()).toBe(400);
});
