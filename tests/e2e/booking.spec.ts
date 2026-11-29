import { expect, login, test } from "../helpers";

test("visitor books a slot; it becomes blocked; owner sees who booked", async ({ page, browser }) => {
  await page.goto("/book");
  const free = page.locator(".slot.free").first();
  await expect(free).toBeVisible();
  await free.click();
  await page.getByLabel("Your name *").fill("Test Visitor");
  await page.getByLabel("Email *").fill("visitor@example.com");
  await page.getByLabel("What should we talk about? *").fill("Intro call");
  await page.getByRole("button", { name: "Confirm booking" }).click();
  await expect(page.getByText("You're booked!")).toBeVisible();

  // Public view: the slot is blocked and shows no details.
  const res = await page.request.get(`/api/slots?from=${new Date().toISOString()}&to=${new Date(Date.now() + 14 * 86_400_000).toISOString()}`);
  const json = await res.json();
  expect(json.events).toBeUndefined();
  expect(JSON.stringify(json)).not.toContain("Test Visitor");
  expect(json.slots.some((s: { status: string }) => s.status === "busy")).toBe(true);

  // Owner (separate session) sees the booking details.
  const owner = await browser.newPage();
  await login(owner);
  await owner.goto("/admin/calendar");
  await expect(owner.getByText("Test Visitor")).toBeVisible();
  await expect(owner.getByText("Intro call")).toBeVisible();
  await owner.goto("/book");
  await expect(owner.locator(".slot.busy", { hasText: "Test Visitor" }).first()).toBeVisible();

  // Cancelling frees it again.
  await owner.goto("/admin/calendar");
  await owner.getByRole("button", { name: "Cancel" }).first().click();
  await expect(owner.getByText("Nothing booked.")).toBeVisible();
  await owner.close();
});

test("the same slot can't be booked twice, and off-schedule times are rejected", async ({ request }) => {
  const now = new Date();
  const res = await request.get(`/api/slots?from=${now.toISOString()}&to=${new Date(now.getTime() + 14 * 86_400_000).toISOString()}`);
  const slot = (await res.json()).slots.find((s: { status: string }) => s.status === "free");
  const body = { start: slot.start, name: "A", email: "a@example.com", topic: "t" };
  expect((await request.post("/api/book", { data: body })).status()).toBe(200);
  expect((await request.post("/api/book", { data: { ...body, name: "B" } })).status()).toBe(409);
  expect((await request.post("/api/book", { data: { ...body, start: "2030-01-01T03:07:00.000Z" } })).status()).toBe(400);
});
