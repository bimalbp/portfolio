import fs from "node:fs";
import path from "node:path";
import { solidPng } from "../global-setup";
import { expect, login, test } from "../helpers";

test("admin pages and APIs require sign-in", async ({ page, request }) => {
  await page.goto("/admin/resume");
  await expect(page).toHaveURL(/\/admin\/login/);
  await page.getByLabel("Password").fill("wrong");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Wrong password.")).toBeVisible();
  expect((await request.post("/api/admin/upload-url", { data: {} })).status()).toBe(401);
  expect((await request.post("/api/admin/parse-resume", { multipart: { file: { name: "a.txt", mimeType: "text/plain", buffer: Buffer.from("x") } } })).status()).toBe(401);
});

test("editing the resume updates the live page without a redeploy", async ({ page }) => {
  await login(page);
  await page.goto("/admin/resume");
  const headline = page.getByLabel("Headline");
  await headline.fill("Staff Engineer (e2e)");
  await page.getByRole("button", { name: "Save resume" }).click();
  await expect(page.getByText("Resume saved.")).toBeVisible();
  await page.goto("/hire-me");
  await expect(page.getByText("Staff Engineer (e2e)")).toBeVisible();
});

test("writing and publishing a post", async ({ page }) => {
  await login(page);
  await page.goto("/admin/posts/new");
  await page.getByLabel("Title").fill("E2E post");
  await page.locator("#body").fill("Written by **Playwright**.");
  await page.getByLabel(/Published/).check();
  await page.getByRole("button", { name: "Save post" }).click();
  await expect(page).toHaveURL(/\/admin\/posts\/[\w-]+\?saved=1/);
  await page.goto("/ramblings/e2e-post");
  await expect(page.getByRole("heading", { name: "E2E post" })).toBeVisible();
  await expect(page.locator(".prose strong")).toHaveText("Playwright");
});

test("uploading pictures adds them to the gallery", async ({ page }, testInfo) => {
  await login(page);
  await page.goto("/admin/pics");
  const file = path.join(testInfo.outputDir, "upload.png");
  fs.mkdirSync(testInfo.outputDir, { recursive: true });
  fs.writeFileSync(file, solidPng(400, 300, [120, 80, 200]));
  await page.getByLabel(/Caption/).fill("Uploaded in e2e");
  await page.locator('input[type=file][multiple]').setInputFiles(file);
  await expect(page.getByText("Added 1 picture.")).toBeVisible();
  await page.goto("/pics");
  await expect(page.getByText("Uploaded in e2e")).toBeVisible();
});

test("blocking time shows as busy to visitors", async ({ page }) => {
  await login(page);
  await page.goto("/admin/calendar");
  // Block the whole of the next 10 days.
  const fmt = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  const start = new Date();
  start.setMinutes(0, 0, 0);
  await page.getByLabel("From").fill(fmt(start));
  await page.getByLabel("To").fill(fmt(new Date(start.getTime() + 10 * 86_400_000)));
  await page.getByLabel(/Label/).fill("Vacation");
  await page.getByRole("button", { name: "Block time" }).click();
  await expect(page.getByText("Time blocked.")).toBeVisible();

  const now = new Date();
  const res = await page.request.get(`/api/slots?from=${now.toISOString()}&to=${new Date(now.getTime() + 7 * 86_400_000).toISOString()}`);
  const { slots } = await res.json();
  expect(slots.length).toBeGreaterThan(0);
  expect(slots.every((s: { status: string }) => s.status === "busy")).toBe(true);

  await page.getByRole("button", { name: "Unblock" }).first().click();
  await expect(page.getByRole("button", { name: "Unblock" })).toHaveCount(0);
});
