import type { Browser, Page } from "@playwright/test";
import { EXPIRED_LINK, SEEDED_LINK } from "../global-setup";
import { expect, linkToken, login, test } from "../helpers";

// Gated resume view: owner-made share links (/r/<token>) -> /view with a recruiter chat.
// The chat is always mocked with page.route; the direct-API tests only hit paths that return
// before Claude is called (401 / 400). Never call the real Claude API from tests.

const ANSWER = "Bimal is authorized to work in the US and needs no sponsorship.";
const SECRETS = ["SECRET-AGENT-NOTE", "KB-PUBLIC-BODY", "KB-TRUSTED-BODY", "KB-PRIVATE-BODY"];

/** Mocks both chat endpoints so nothing in this page can reach Claude. */
async function mockChats(page: Page, onView?: (body: unknown) => void) {
  await page.route("**/api/view/chat", async (route) => {
    onView?.(route.request().postDataJSON());
    await route.fulfill({ status: 200, contentType: "text/plain", body: ANSWER });
  });
  await page.route("**/api/chat", (route) => route.fulfill({ status: 500, body: "mocked" }));
}

/** A visitor in its own browser context (no owner cookie), mocked chats. */
async function visitor(browser: Browser, onView?: (body: unknown) => void) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await mockChats(page, onView);
  return { ctx, page };
}

/** The "New entry" form (each existing entry has its own form with the same labels). */
const newEntry = (page: Page) => page.locator("form").filter({ has: page.getByRole("heading", { name: "New entry" }) });
const linkItem = (page: Page, label: string) => page.getByTestId("share-link").filter({ hasText: label });

test("owner edits knowledge entries", async ({ page }) => {
  await login(page);
  await page.goto("/admin/knowledge");
  await expect(page.getByRole("heading", { name: "Entries (3)" })).toBeVisible();

  const form = newEntry(page);
  await form.getByLabel("Topic").fill("Notice period");
  await form.getByLabel("Role (optional)").fill("Senior Engineer · Acme");
  await form.getByLabel("Who can see it").selectOption("trusted");
  await form.getByLabel("Answer (Markdown)").fill("Two weeks.");
  await form.getByRole("button", { name: "Add entry" }).click();
  await expect(form.getByRole("status")).toHaveText(/Entry added\./);
  await expect(page.getByRole("heading", { name: "Entries (4)" })).toBeVisible();

  const entry = page.locator("details").filter({ hasText: "Notice period" });
  await entry.locator("summary").click();
  await expect(entry.getByLabel("Who can see it")).toHaveValue("trusted");
  await entry.getByLabel("Answer (Markdown)").fill("Four weeks.");
  await entry.getByLabel("Who can see it").selectOption("public");
  await entry.getByRole("button", { name: "Save entry" }).click();
  await expect(entry.getByRole("status")).toHaveText(/Entry saved\./);

  await page.reload();
  const saved = page.locator("details").filter({ hasText: "Notice period" });
  await saved.locator("summary").click();
  await expect(saved.getByLabel("Answer (Markdown)")).toHaveValue("Four weeks.");
  await expect(saved.getByLabel("Who can see it")).toHaveValue("public");

  await saved.getByRole("button", { name: "Delete entry" }).click();
  await expect(page.getByRole("heading", { name: "Entries (3)" })).toBeVisible();
  await expect(page.locator("details").filter({ hasText: "Notice period" })).toHaveCount(0);
});

test("knowledge entries need a topic and an answer", async ({ page }) => {
  await login(page);
  await page.goto("/admin/knowledge");
  // Bypass the browser's `required` check so the server-side validation is exercised.
  const form = newEntry(page);
  await form.evaluate((f) => f.setAttribute("novalidate", ""));
  await form.getByLabel("Topic").fill("Only a topic");
  await form.getByRole("button", { name: "Add entry" }).click();
  await expect(form.getByRole("alert")).toHaveText("Write the answer.");
  await expect(page.getByRole("heading", { name: "Entries (3)" })).toBeVisible();
});

test("owner creates a link; visitor lands on /view and asks a question", async ({ page, browser }) => {
  await login(page);
  await page.goto("/admin/links");
  await page.getByLabel("Who it's for (only you see this)").fill("Jane at Initech");
  await page.getByLabel("Tier").selectOption("trusted");
  await page.getByLabel("Expires after (days)").fill("3");
  await page.getByRole("button", { name: "Create link" }).click();
  await expect(page.getByRole("status")).toHaveText(/Link created/);

  const item = linkItem(page, "Jane at Initech");
  await expect(item.getByText("trusted", { exact: true })).toBeVisible();
  await expect(item.getByText("active", { exact: true })).toBeVisible();
  await expect(item.getByText(/opened 0 times/)).toBeVisible();
  const share = page.getByLabel("Share link for Jane at Initech");
  await expect(share).toHaveValue(/^https?:\/\/[^/]+\/r\/[\w-]+\.[\w-]+$/);
  const url = await share.inputValue();

  let sent: unknown;
  const v = await visitor(browser, (b) => (sent = b));
  const res = await v.page.goto(url);
  await expect(v.page).toHaveURL(/\/view$/);
  expect(res!.status()).toBe(200);
  expect(res!.headers()["x-robots-tag"]).toContain("noindex");
  const html = await res!.text();
  for (const s of SECRETS) expect(html).not.toContain(s);
  expect(html).not.toContain(url.split("/r/")[1]); // the token itself stays out of the page

  // The cookie carrying the token is not readable by page scripts.
  const cookie = (await v.ctx.cookies()).find((c) => c.name === "view_link");
  expect(cookie?.httpOnly).toBe(true);

  await expect(v.page.getByText("Senior Software Engineer")).toBeVisible();
  await expect(v.page.getByText("Built a ledger service handling 4K TPS")).toBeVisible();
  await expect(v.page.getByText("Questions you ask here are saved and visible to Bimal.")).toBeVisible();
  await v.page.getByLabel("Your question").fill("Does Bimal need sponsorship?");
  await v.page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(v.page.getByText(ANSWER)).toBeVisible();
  expect(sent).toEqual({ messages: [{ role: "user", content: "Does Bimal need sponsorship?" }] });
  // /view has no export (that's a /hire-me feature).
  await expect(v.page.getByRole("link", { name: /Export resume/ })).toHaveCount(0);
  await v.ctx.close();

  await page.reload();
  await expect(linkItem(page, "Jane at Initech").getByText(/opened 1 time ·/)).toBeVisible();
});

test("owner sees questions asked through a link", async ({ page }) => {
  await login(page);
  await page.goto("/admin/links");
  const item = linkItem(page, "Seeded recruiter");
  await item.getByText("Questions asked (1)").click();
  await expect(item.getByText("Seeded question about Go?")).toBeVisible();
  await expect(item.getByText("Seeded answer: yes, Go is listed.")).toBeVisible();
  // Expired links show their status and offer no share URL.
  const old = linkItem(page, "Old recruiter");
  await expect(old.getByText("expired", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Share link for Old recruiter")).toHaveCount(0);
});

test("link admin and knowledge admin require sign-in", async ({ page }) => {
  for (const path of ["/admin/links", "/admin/knowledge"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(page.locator("body")).not.toContainText("Seeded recruiter");
    await expect(page.locator("body")).not.toContainText("KB-PUBLIC-BODY");
  }
});

test("tampered, expired, foreign-signed and garbage tokens get 404", async ({ request }) => {
  const good = linkToken(SEEDED_LINK);
  const [payload, sig] = good.split(".");
  const flipped = sig.slice(0, -2) + (sig.at(-2) === "A" ? "B" : "A") + sig.at(-1);
  const upgraded = Buffer.from(JSON.stringify({ l: SEEDED_LINK.id, t: "trusted", e: Math.floor(Date.parse(SEEDED_LINK.expiresAt) / 1000) })).toString("base64url");
  const bad = [
    `${payload}.${flipped}`, // signature altered
    `${upgraded}.${sig}`, // payload altered (tier upgrade) with the old signature
    linkToken({ ...SEEDED_LINK, tier: "trusted" }), // correctly signed, but disagrees with the stored link
    linkToken(EXPIRED_LINK), // validly signed, expired
    linkToken(SEEDED_LINK, "some-other-secret-some-other-secret"), // signed with the wrong key
    "not-a-token",
  ];
  for (const t of bad) {
    const res = await request.get(`/r/${t}`, { maxRedirects: 0 });
    expect(res.status(), t).toBe(404);
    expect(res.headers()["x-robots-tag"]).toContain("noindex");
    expect(res.headers()["set-cookie"]).toBeUndefined();
  }
  // Sanity check: the untouched token works.
  const ok = await request.get(`/r/${good}`, { maxRedirects: 0 });
  expect(ok.status()).toBe(303);
  expect(ok.headers()["location"]).toMatch(/\/view$/);
  expect(ok.headers()["x-robots-tag"]).toContain("noindex");
});

test("without a link cookie /view is 404 and the chat is 401", async ({ request }) => {
  const view = await request.get("/view");
  expect(view.status()).toBe(404);
  expect(view.headers()["x-robots-tag"]).toContain("noindex");
  for (const s of SECRETS) expect(await view.text()).not.toContain(s);
  // Returns before any model call.
  const chat = await request.post("/api/view/chat", { data: { messages: [{ role: "user", content: "hi" }] } });
  expect(chat.status()).toBe(401);
});

test("view chat API: valid cookie with a bad body is 400 (direct API, never reaches Claude)", async ({ request }) => {
  // Opening the link stores the HttpOnly cookie in this request context.
  const open = await request.get(`/r/${linkToken(SEEDED_LINK)}`);
  expect(open.status()).toBe(200);
  expect(open.url()).toMatch(/\/view$/);
  expect(open.headers()["x-robots-tag"]).toContain("noindex");
  for (const s of SECRETS) expect(await open.text()).not.toContain(s);

  for (const data of [{}, { messages: [] }, { messages: [{ role: "assistant", content: "no question" }] }, { messages: "hi" }]) {
    const res = await request.post("/api/view/chat", { data });
    expect(res.status(), JSON.stringify(data)).toBe(400);
  }
  const notJson = await request.post("/api/view/chat", { headers: { "Content-Type": "application/json" }, data: "{not json" });
  expect(notJson.status()).toBe(400);
});

test("revoking a link blocks a visitor who already has it open", async ({ page, browser }) => {
  const v = await visitor(browser);
  const token = linkToken(SEEDED_LINK);
  await v.page.goto(`/r/${token}`);
  await expect(v.page).toHaveURL(/\/view$/);
  await expect(v.page.getByLabel("Your question")).toBeVisible();

  await login(page);
  await page.goto("/admin/links");
  await linkItem(page, "Seeded recruiter").getByRole("button", { name: "Revoke" }).click();
  await expect(linkItem(page, "Seeded recruiter").getByText("revoked", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Share link for Seeded recruiter")).toHaveCount(0);

  // Same visitor, same cookie: the page and the chat are now closed.
  const reload = await v.page.reload();
  expect(reload!.status()).toBe(404);
  const chat = await v.ctx.request.post("/api/view/chat", { data: { messages: [{ role: "user", content: "still there?" }] } });
  expect(chat.status()).toBe(401);
  // Re-opening the link doesn't work either.
  expect((await v.ctx.request.get(`/r/${token}`, { maxRedirects: 0 })).status()).toBe(404);
  await v.ctx.close();
});
