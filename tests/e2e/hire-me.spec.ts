import { expect, test } from "../helpers";

// The chat API is mocked so tests never call Claude (no cost, deterministic).
// The real model is exercised manually; see CLAUDE.md.

const ANSWER = "Bimal is open to remote roles and can start two weeks after an offer.";

test("resume renders, private notes never reach the browser", async ({ page }) => {
  const res = await page.goto("/hire-me");
  await expect(page.getByText("Senior Software Engineer")).toBeVisible();
  await expect(page.getByText("Built a ledger service handling 4K TPS")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Certifications" })).toBeVisible();
  expect(await res!.text()).not.toContain("SECRET-AGENT-NOTE");
});

test("chat answers stream in and export includes them", async ({ page }) => {
  let sent: unknown;
  await page.route("/api/chat", async (route) => {
    sent = route.request().postDataJSON();
    await route.fulfill({ status: 200, contentType: "text/plain", body: ANSWER });
  });
  await page.goto("/hire-me");
  await page.getByLabel("Your question").fill("Is Bimal open to remote work?");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByText(ANSWER)).toBeVisible();
  expect(sent).toEqual({ messages: [{ role: "user", content: "Is Bimal open to remote work?" }] });

  await page.getByRole("link", { name: /Export resume/ }).click();
  await expect(page.getByRole("heading", { name: "Clarifications" })).toBeVisible();
  await expect(page.getByText("Q: Is Bimal open to remote work?")).toBeVisible();
  await expect(page.getByText(ANSWER)).toBeVisible();

  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download Markdown" }).click()]);
  const md = await (await download.createReadStream()).toArray();
  const text = Buffer.concat(md).toString();
  expect(text).toContain("## Clarifications");
  expect(text).toContain(ANSWER);
  expect(text).not.toContain("SECRET-AGENT-NOTE");
});

test("failed chat replies are not exported", async ({ page }) => {
  await page.route("/api/chat", (route) =>
    route.fulfill({ status: 200, contentType: "text/plain", body: "\u0000ERR:The assistant is unavailable right now." }),
  );
  await page.goto("/hire-me");
  await page.getByLabel("Your question").fill("Anything?");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByText("The assistant is unavailable right now.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Export resume/ })).toHaveCount(0);
});
