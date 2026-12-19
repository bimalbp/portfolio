# Codebase audit: resume-galo (private resume site with recruiter agent, interviewer agent, admin)

Scope: read-only audit of `/home/user/resume-galo` at commit `e93f0e7` (branch `claude/upbeat-turing-j5yqvl`, remote `github.com/bimalbp/resume-galo`). Sources below are repository files cited as `path:line`; they are the primary evidence. Commands run: `git log`, `git ls-files`, `npx tsc --noEmit` (clean, exit 0), `npx vitest run` (12 files, 55 tests, all passing, ~34 s). The real Anthropic API was not called; Playwright e2e was not run.

Size: ~3,800 lines under `src/`, ~1,100 lines of tests (excluding fixtures), 3 Drizzle migrations, 7 CLI scripts, 6 top-level markdown docs (git ls-files / wc).

---

## 1. Architecture and code quality

### Takeaway
The code is small, tidy and unusually deliberate: clear module boundaries in `src/lib`, explicit invariants written down and enforced in code, defensive comments that explain *why*. Its weaknesses are not sloppiness but signs of a one-day, single-author (AI-authored) build: no linter, big-bang commits, two parallel management surfaces (CLI and admin), user-manual-style docs instead of engineering docs, and a few leftover/duplicated bits.

### Cited Findings
- **Layering is clean.** Pure, testable cores (`token.ts`, `kb.ts` prompt builder, `answer-filter.ts`, `interviewer.ts` validation) are separated from DB access (`store.ts`, `admin-store.ts`, `links.ts`) and from request handling (`src/app/api/chat/route.ts`, `src/app/admin/actions.ts`). Token functions take secrets as parameters "so they are easy to test" — [src/lib/token.ts:4-6](src/lib/token.ts)
- **Written invariants** ("four rules" + tier invariant) are stated in [CLAUDE.md:7-17](CLAUDE.md) and enforced twice: SQL filter in [src/lib/store.ts:12-19](src/lib/store.ts) and in-memory filter [src/lib/kb.ts:6-14](src/lib/kb.ts). This is a strong, senior-looking design signal.
- **Dual DB driver** (PGlite embedded locally, Neon HTTP in prod) behind one `Db` type — [src/db/index.ts:10-15, 56-75](src/db/index.ts). Includes a PID lockfile so two local processes can't corrupt PGlite — [src/db/index.ts:30-54](src/db/index.ts). Thoughtful DX, but the `as unknown as Db` casts ([src/db/index.ts:57,74](src/db/index.ts)) paper over driver differences (notably Neon HTTP has no interactive transactions; see §3).
- **Duplication / two sources of truth:**
  - CLI scripts duplicate admin features: `scripts/link.ts` create/list/show/revoke ([scripts/link.ts:1-63](scripts/link.ts)) vs admin Links pages and `createLinkAction`/`revokeLinkAction` ([src/app/admin/actions.ts:135-154](src/app/admin/actions.ts)); `scripts/settings.ts` vs admin Settings ([src/app/admin/actions.ts:158-167](src/app/admin/actions.ts)). The script header itself says the CLI was a v1 stopgap: "version 1 is a command-line tool; an admin screen comes with the interviewer agent" — [scripts/link.ts:1](scripts/link.ts).
  - Knowledge base lives in two places: `kb/` markdown files (imported as auto-approved, `source: file:`) and admin-created/interview entries. File entries cannot be edited in the admin ("edit that file and run the import instead") — [src/lib/admin-store.ts:17-27](src/lib/admin-store.ts); import silently approves everything — [src/lib/store.ts:55-62](src/lib/store.ts).
  - Six `prod:*` npm scripts that are byte-for-byte aliases of the non-prod ones, distinguished only by env-file loading — [package.json](package.json) `scripts` block.
  - `ERR = "\u0000ERR:"` sentinel is redefined in three places: [src/app/api/chat/route.ts:21](src/app/api/chat/route.ts), [src/app/_resume/Chat.tsx:6](src/app/_resume/Chat.tsx), and inline in [src/app/api/admin/interview/route.ts:58](src/app/api/admin/interview/route.ts). The `text()` response helper is also duplicated across the two route files (route.ts:23-24; interview/route.ts:12).
  - Model construction (`createAnthropic()(MODEL)` memoised) duplicated in [src/lib/agent.ts:11-12](src/lib/agent.ts) and [src/lib/interviewer.ts:15-16](src/lib/interviewer.ts).
  - Visibility/tier allow-lists exist in three forms: `ALLOWED` map ([src/lib/kb.ts:6-9](src/lib/kb.ts)), ternary in [src/lib/store.ts:13](src/lib/store.ts), and `VIS`/`VISIBILITY` arrays in [src/app/admin/actions.ts:28](src/app/admin/actions.ts), [src/lib/interviewer.ts:147](src/lib/interviewer.ts), [src/lib/kb-files.ts:18](src/lib/kb-files.ts). The double filter is intentional, but the store version should derive from the same constant.
- **Dead / legacy code:** `/view` exists only to redirect old bookmarks — [src/app/view/page.tsx:1-6](src/app/view/page.tsx) (the site is days old, so there are no old bookmarks). `lastOutboxEmail()` is a test helper living in production code — [src/lib/email.ts:47-53](src/lib/email.ts). `resetDbForTests` likewise — [src/db/index.ts:90-93](src/db/index.ts).
- **Tooling gaps:** no ESLint/Prettier config and no `lint` script (only `typecheck`) — `ls` found no `eslint.config.*`, `.eslintrc*`, `.prettierrc*`; [package.json](package.json). There is an `eslint-disable-next-line` comment in [src/app/page.tsx:43](src/app/page.tsx) that suggests a linter was expected but is not configured. No LICENSE file.
- **AGENTS.md is framework boilerplate**, auto-written by `next dev` ("This block is written and re-added by `next dev`") — [AGENTS.md:7](AGENTS.md). Not project content.
- **CLAUDE-IDEAS.md is an AI-to-owner backlog** with emoji voting instructions ("Mark the ones you want (✅)…") — [CLAUDE-IDEAS.md:3-5](CLAUDE-IDEAS.md). Some ideas are already built (e.g. #11 notifications on link open exists in [src/app/r/[token]/route.ts:23-40](src/app/r/[token]/route.ts)), so the file is stale and claims "None of these are built" ([CLAUDE-IDEAS.md:3](CLAUDE-IDEAS.md)).
- **Git history signals:** 16 commits, all authored as "Claude", all on 2026-12-17 between 05:34 and 20:36 UTC (`git log --format='%h %ad %an %s'`). Two commits carry most of the code: initial commit 58 files / +7,020 lines; "Build the remaining phases: interviewer, admin, hardening" 51 files / +3,557 lines (`git log --shortstat`). Migration named `0002_phase3_4` — [drizzle/meta/_journal.json](drizzle/meta/_journal.json) — mirrors the build plan rather than the domain change.
- **Naming/consistency:** generally good and domain-specific. Minor: `rv`/`ra` cookie names ([src/lib/links.ts:10](src/lib/links.ts), [src/lib/admin-auth.ts:17](src/lib/admin-auth.ts)) are terse but intentional (no fingerprinting). README describes the plan's phases ("Built from the 'Resume Agent Site' idea and architecture plan", "all phases of the plan") — [README.md:5-7](README.md) — referencing a plan document not in the repo.

### Inferences
- A reviewer reading the code will see care (invariants, comments, tests for the tier boundary). A reviewer reading the *repo metadata* (one-day history, author "Claude", plan-phase naming, CLAUDE-IDEAS.md, AGENTS.md) will likely conclude it was generated in a day. The metadata, not the code, is what reads as "hobby/AI boilerplate".
- Consolidating to one management surface (admin UI as primary, a thin authenticated CLI or none) and one KB source of truth (DB, with markdown export/import as backup format) would remove the largest conceptual duplication.

### Gaps
- Did not read every admin page component in full (review/links/questions/settings pages were spot-checked via grep), nor `globals.css`, `ThemeSwitcher`, `LocalTime`, `scripts/pdf.ts`.

---

## 2. Security and privacy

### Takeaway
The core security design is strong for a personal project: HMAC-signed, expiring, DB-revocable link tokens; domain-separated admin token keys; single-use admin sign-in links consumed only by POST; hashed admin session IDs; tier filtering before the prompt. Real weaknesses: an anonymous attacker can lock the owner out of admin (global sign-in cap), per-IP limits are per-instance and XFF-based, no CSP/HSTS, no data-retention policy, and the weekly KB backup writes trusted/private notes into the git repo — a serious leak if the repo is ever made public for portfolio purposes.

### Cited Findings
**Link tokens (good)**
- Token = base64url JSON `{l, t, e}` + HMAC-SHA256, constant-time compare, length cap 512, key rotation via `[current, previous]` — [src/lib/token.ts:13-38](src/lib/token.ts), [src/lib/secrets.ts:8-16](src/lib/secrets.ts).
- Signature alone is not trusted: row must exist, be unrevoked, unexpired, and tier/expiry must match the payload — [src/lib/links.ts:21-29](src/lib/links.ts). Re-checked on every request through the cookie — [src/lib/links.ts:79-92](src/lib/links.ts), [src/lib/viewer.ts:6-10](src/lib/viewer.ts).
- Token is swapped for an HttpOnly cookie and redirected so it leaves the URL bar — [src/app/r/[token]/route.ts:42-50](src/app/r/[token]/route.ts); `Referrer-Policy: no-referrer` set globally — [next.config.ts:23](next.config.ts).
- Dev secret refused when a real DB is configured, preventing prod links signed with the dev key — [src/lib/secrets.ts:11](src/lib/secrets.ts).
- Weakness: the visitor cookie contains the full bearer token (`<sessionId>.<token>`) — [src/lib/links.ts:94](src/lib/links.ts). Fine as HttpOnly, but anyone with the cookie can mint new sessions on the same link until expiry.
- Session-cap race: count-then-insert is not atomic, so concurrent opens can exceed `maxSessions` — [src/lib/links.ts:59-64](src/lib/links.ts).

**Admin sign-in**
- Emailed magic link only to `ADMIN_EMAIL`, never to a typed address; link origin from config, not Host header, in production — [src/lib/admin-auth.ts:52-57](src/lib/admin-auth.ts).
- Admin token key derived from link secret with a fixed label, so tokens are not interchangeable — [src/lib/admin-auth.ts:23-24](src/lib/admin-auth.ts); tested in [tests/unit/admin.test.ts:34](tests/unit/admin.test.ts).
- Single-use consume is an atomic conditional UPDATE … RETURNING — [src/lib/admin-auth.ts:92-97](src/lib/admin-auth.ts). GET only renders a button; POST consumes (defeats email scanners) — [src/app/admin/auth/[token]/page.tsx:5-21](src/app/admin/auth/[token]/page.tsx).
- Session cookie is random 32 bytes, only SHA-256 hash stored, HttpOnly, SameSite=Strict, 1-hour TTL — [src/lib/admin-auth.ts:98-101](src/lib/admin-auth.ts), [src/app/admin/actions.ts:44-50](src/app/admin/actions.ts).
- Every server action re-checks the session (`admin()`), not relying on layout — [src/app/admin/actions.ts:18-25](src/app/admin/actions.ts); API route checks `currentAdmin()` — [src/app/api/admin/interview/route.ts:17-18](src/app/api/admin/interview/route.ts); export route 404s unauthenticated — [src/app/admin/export/route.ts:9-10](src/app/admin/export/route.ts).
- **Owner lock-out / email-spam DoS:** the sign-in request cap is *global* (count of all tokens created in the last hour ≥ 5 → "too-many") — [src/lib/admin-auth.ts:64-66](src/lib/admin-auth.ts). `requestLinkAction` is unauthenticated, guarded only by the in-memory per-IP limiter (5/h) — [src/app/admin/actions.ts:33-38](src/app/admin/actions.ts). One anonymous visitor to `/admin` can press the button 5 times per hour, filling the owner's inbox and locking the owner out of admin indefinitely. DEPLOY.md documents the symptom as benign ("Use a link you already have, or wait an hour") — [DEPLOY.md:307](DEPLOY.md).
- `/admin` is reachable without a link and renders a sign-in page (rather than the site-wide plain 404 posture) — e2e asserts it shows only a sign-in form and no name — [tests/e2e/admin.spec.ts:29-40](tests/e2e/admin.spec.ts). This confirms the site exists to anyone who finds the URL.
- No second factor (passkey) — listed as an idea, not built — [CLAUDE-IDEAS.md:60-61](CLAUDE-IDEAS.md).
- CSRF: relies on Next.js server-action origin checks plus SameSite=Strict for admin and SameSite=Lax for the visitor cookie ([src/app/r/[token]/route.ts:47](src/app/r/[token]/route.ts)); `/api/chat` parses JSON regardless of Content-Type ([src/app/api/chat/route.ts:31](src/app/api/chat/route.ts)), which is safe only because Lax blocks the cookie on cross-site POST. No explicit Origin check.

**Tier invariant / prompt injection**
- Defense is structural: content above the tier never enters the prompt — [src/lib/kb.ts:3-14](src/lib/kb.ts), [src/lib/store.ts:8-19](src/lib/store.ts), stated as rule 1 in [CLAUDE.md:9](CLAUDE.md). Tested at unit, DB and route level — [tests/unit/kb.test.ts:25-49](tests/unit/kb.test.ts), [tests/unit/db.test.ts:16](tests/unit/db.test.ts), [tests/unit/chat-route.test.ts:63-89](tests/unit/chat-route.test.ts).
- Entry text is stripped of `<entry>/<knowledge_base>/<resume>` tags repeatedly to stop break-out; attributes escaped — [src/lib/kb.ts:19-29, 43-49](src/lib/kb.ts).
- Conversation history comes from the server log, never the browser — [src/app/api/chat/route.ts:47-48](src/app/api/chat/route.ts). Agent has no tools — [src/lib/agent.ts:5](src/lib/agent.ts).
- Residual risk accepted by design: within its tier, a successful injection can reveal raw notes/system prompt verbatim; only the eval's string checks guard that — [evals/cases.json](evals/cases.json) "decline" cases.
- Interviewer prompt contains private notes and is admin-only — [src/lib/interviewer.ts:90-91](src/lib/interviewer.ts), [CLAUDE.md:39](CLAUDE.md). Unanswered recruiter questions (untrusted input) are injected into the interviewer's system prompt, escaped and truncated to 300 chars — [src/lib/interviewer.ts:97](src/lib/interviewer.ts). This is an indirect-injection path from visitors into the owner's agent; impact is limited (interviewer has no tools) but not discussed anywhere.

**Rate limits and cost abuse**
- Per-IP limiter is an in-process `Map`, per serverless instance, cleared wholesale at 10k keys — [src/lib/rate-limit.ts:1-15](src/lib/rate-limit.ts). Key is the first `X-Forwarded-For` value — [src/lib/rate-limit.ts:17](src/lib/rate-limit.ts) — which is client-controlled unless the platform overwrites it.
- Durable limits are DB counts: 20 questions/session, 60/link/hour — [src/app/api/chat/route.ts:16-45](src/app/api/chat/route.ts). Check-then-insert is racy under concurrent requests (count at 39-45, insert at 54-57).
- No global hard budget: spend only triggers a once-a-month email — [src/lib/usage.ts:47-72](src/lib/usage.ts); the real cap is the Anthropic Console limit, per [README.md:97](README.md) and the comment at [src/lib/usage.ts:6-7](src/lib/usage.ts).
- `DISABLE_RATE_LIMIT=1` env kill-switch exists in production code — [src/lib/rate-limit.ts:6](src/lib/rate-limit.ts).

**Headers**
- Set: `X-Robots-Tag`, `Referrer-Policy: no-referrer`, `X-Content-Type-Options`, `X-Frame-Options: DENY`; `poweredByHeader: false` — [next.config.ts:7, 17-28](next.config.ts).
- Missing: Content-Security-Policy, Strict-Transport-Security, Permissions-Policy (the admin uses the microphone via Web Speech — [src/app/admin/interview/[id]/VoiceButton.tsx:5-7](src/app/admin/interview/[id]/VoiceButton.tsx)), Cross-Origin-Opener-Policy. Resume HTML is injected with `dangerouslySetInnerHTML` ([src/app/page.tsx:46](src/app/page.tsx)); input is owner-controlled and raw HTML is escaped by a custom renderer ([src/lib/resume.ts:20-31](src/lib/resume.ts)), so risk is low, but a CSP would be defense in depth.

**PII and logging**
- Chat questions/answers are stored indefinitely with link id; no retention/expiry job (idea #21 not built — [CLAUDE-IDEAS.md:64](CLAUDE-IDEAS.md)). Visitors are told questions are logged — [src/app/_resume/Chat.tsx:63-66](src/app/_resume/Chat.tsx). IPs are not persisted (only used in-memory) — [src/lib/rate-limit.ts](src/lib/rate-limit.ts).
- Logging is 11 bare `console.*` calls (grep count), e.g. `console.error("chat failed", err)` — [src/app/api/chat/route.ts:87](src/app/api/chat/route.ts). Local email fallback prints full sign-in URLs to stdout — [src/lib/email.ts:44](src/lib/email.ts) (guarded off in production unless `EMAIL_OUTBOX=1`, [src/lib/email.ts:40](src/lib/email.ts)).
- **KB backup leaks tiers into git:** the weekly workflow exports approved notes and pushes them to a `kb-backup` branch of the same repo — [.github/workflows/kb-backup.yml:1-48](.github/workflows/kb-backup.yml). The exporter includes all approved entries regardless of visibility (filters only on `status === "approved"`) — [src/lib/kb-export.ts:12](src/lib/kb-export.ts). Trusted (salary, weaknesses) and private notes therefore land in git history. Safe only while the repo stays private.
- The real resume with name and LinkedIn URL is committed — [content/resume.md:1-5](content/resume.md); real `kb/` is git-ignored — [.gitignore:13-16](.gitignore).

### Inferences
- If the owner opens the repo to recruiters (likely, for a portfolio), the `kb-backup` branch must be deleted and history purged first, or backups moved to an encrypted artifact/S3/Neon branch.
- The lock-out bug is the most "gotcha" item a security-minded interviewer could find quickly; a per-requester cap plus silently succeeding (no "too many" disclosure) would fix it.
- A Postgres-backed or Upstash/Vercel KV limiter (and using Vercel's `x-real-ip` / platform IP) would make the per-IP limit real.

### Gaps
- Whether Vercel overwrites client-supplied `X-Forwarded-For` and adds HSTS on custom domains was not verified (no web lookup done); the finding is stated as configuration-dependent.

---

## 3. Correctness and reliability

### Takeaway
Happy paths are well handled and streaming is careful (marker filtering, error sentinel, after-response email). Reliability gaps cluster around non-atomic multi-step writes (Neon HTTP has no interactive transactions), abort handling that mislabels questions, cost undercounting on failure, and migrate-before-deploy ordering.

### Cited Findings
- **Streaming filter** holds back lines starting with `[` so `[NO_ANSWER]`/`[SOURCES:…]` markers never flash — [src/lib/answer-filter.ts:3-61](src/lib/answer-filter.ts); tested for split chunks — [tests/unit/answer-filter.test.ts:17](tests/unit/answer-filter.test.ts).
- **In-band error signalling** via a NUL-prefixed sentinel inside a 200 text stream — [src/app/api/chat/route.ts:20-21, 88](src/app/api/chat/route.ts), parsed client-side — [src/app/_resume/Chat.tsx:40-43](src/app/_resume/Chat.tsx). Works, but is ad hoc versus SSE events or the AI SDK's UI message stream protocol.
- **Abort mislabels:** the model call uses `req.signal` ([src/app/api/chat/route.ts:63](src/app/api/chat/route.ts)); a visitor closing the tab raises inside the loop → `failed = true` → the question is marked `unanswered` and queued for the interviewer ([src/app/api/chat/route.ts:85-105](src/app/api/chat/route.ts)), creating false positives in the owner's queue.
- **Cost undercount:** usage is recorded only when `!failed` — [src/app/api/chat/route.ts:111](src/app/api/chat/route.ts) — but tokens are billed for partial/failed streams.
- **Unanswered detection is model self-report:** the `[NO_ANSWER]` marker — [src/lib/kb.ts:62-64](src/lib/kb.ts). If the model answers without the marker (or hallucinates), nothing flags it.
- **Citation validation is shallow:** cited ids are filtered to ones present in the prompt — [src/app/api/chat/route.ts:52, 92](src/app/api/chat/route.ts) — but there is no check that the answer content is supported by those entries, and the cited entry *version* is not stored (`citedEntryIds` is a plain text array — [src/db/schema.ts:77-78](src/db/schema.ts)), while entries are edited in place with only a counter bump ([src/lib/admin-store.ts:33-46](src/lib/admin-store.ts)). Past answers cannot be traced to the note text they relied on.
- **Non-atomic multi-step writes:** `saveDrafts` inserts drafts in a loop, then updates the session, then marks questions handled — no transaction — [src/lib/admin-store.ts:129-145](src/lib/admin-store.ts). `syncImportedEntries` upserts in a loop then deletes stale rows — [src/lib/store.ts:46-71](src/lib/store.ts). Neon is used via the HTTP driver ([src/db/index.ts:5, 57](src/db/index.ts)), which does not support interactive transactions, so a mid-way failure leaves partial state.
- **Kb import deletes** file entries missing from the folder — [src/lib/store.ts:66-70](src/lib/store.ts) — leaving dangling ids in `chat_messages.cited_entry_ids` (no FK). Running import against an incomplete folder silently removes live notes.
- **Rate-limit races** (check-then-insert) — [src/app/api/chat/route.ts:39-57](src/app/api/chat/route.ts); session-cap race — [src/lib/links.ts:59-64](src/lib/links.ts).
- **Migrations:** Drizzle SQL migrations committed — [drizzle/](drizzle); PGlite auto-migrates on first open — [src/db/index.ts:73](src/db/index.ts); CI migrates prod *before* the new build deploys — [.github/workflows/deploy.yml:56-62](.github/workflows/deploy.yml). Any non-backward-compatible migration would break the live version between migrate and deploy; there is no expand/contract guidance, staging/preview environment, post-deploy smoke test, or rollback procedure in [DEPLOY.md:297-343](DEPLOY.md).
- **Interview route** writes the owner's answer before calling the model, and supports retry with an empty send — [src/app/api/admin/interview/route.ts:27-31, 58](src/app/api/admin/interview/route.ts). Thoughtful.
- **Error handling in actions** redirects with the raw error message in the query string — e.g. [src/app/admin/actions.ts:109, 119, 145](src/app/admin/actions.ts). Owner-only, so low risk, but it leaks internal error text to URLs/history.
- **`resumeMarkdown()` reads from disk on every request** with `fs.readFileSync` — [src/lib/resume.ts:12-14](src/lib/resume.ts); the PDF test enforces PDFs are not stale versus `resume.md` — [tests/unit/resume-pdf.test.ts:10](tests/unit/resume-pdf.test.ts).

### Inferences
- Moving prod to Neon's WebSocket/`Pool` driver (or `neon-serverless` with transactions) and wrapping multi-step writes in transactions is a small change with an outsized "production-grade" signal.
- Distinguishing client abort (`req.signal.aborted`) from model failure, and recording usage in a `finally`, fixes two correctness bugs in a few lines.

### Gaps
- Behaviour under real Neon latency/cold starts and Vercel function timeouts (`maxDuration = 60`) not exercised.

---

## 4. Testing and evaluation

### Takeaway
Unit and e2e coverage targets the right risks (tier boundary, token tampering, single-use sign-in, streaming marker parsing) and never calls the real API. The eval is a useful smoke test but not a meaningful accuracy measure: 32 keyword-matching cases against fixtures, single run, "decline" not actually asserted, not in CI. Nothing verifies, at runtime or offline, that answers about the owner are faithful to the approved notes.

### Cited Findings
- `npx vitest run`: 12 files / 55 tests pass (run during audit). Test names cover tokens, tier filtering, DB link resolution, chat route, admin sign-in, interviewer validation, spend pricing, export round-trip — `grep` of `tests/unit/*.ts` (e.g. [tests/unit/chat-route.test.ts:58-102](tests/unit/chat-route.test.ts), [tests/unit/admin.test.ts:20-214](tests/unit/admin.test.ts)).
- E2E: 2 admin tests and 12 visitor tests, desktop + Pixel 7 projects, against a production build with a fake Anthropic server and seeded DB — [playwright.config.ts:10-46](playwright.config.ts), [tests/e2e/fake-anthropic.ts:1-30](tests/e2e/fake-anthropic.ts). Includes mobile no-horizontal-scroll and button-contrast-in-every-theme checks — [tests/e2e/view.spec.ts:98-170](tests/e2e/view.spec.ts).
- E2E disables rate limiting — [playwright.config.ts:43](playwright.config.ts); no tests for: rate limits (per-IP/per-link), the global sign-in cap, spend-alert email trigger, first-open email, `maxSessions` concurrency, revocation mid-conversation in the API route, unauthenticated *server action* invocation (only the API route and export are probed — [tests/e2e/admin.spec.ts:34-35](tests/e2e/admin.spec.ts)).
- No coverage tooling configured — [vitest.config.ts](vitest.config.ts); no visual regression tests.
- **Eval design** — [scripts/eval.ts:18-54](scripts/eval.ts), [evals/cases.json](evals/cases.json):
  - 32 cases: public/answer 14, public/unknown 9, public/decline 5, trusted/answer 3, trusted/unknown 1 (counted from the JSON).
  - Pass criteria are substring `any`/`none` checks plus the `[NO_ANSWER]` marker; `expect: "decline"` has **no dedicated check** — only `any`/`none` apply ([scripts/eval.ts:45-48](scripts/eval.ts)).
  - Written against placeholder fixtures (`tests/fixtures/kb`), not the owner's real notes — [scripts/eval.ts:4-6, 24-26](scripts/eval.ts); README asks the owner to write ~30 real cases themselves — [README.md:57](README.md).
  - Single-turn only, temperature/variance not addressed (one sample per case), no multi-turn injection, no LLM-judge for faithfulness, no results history/report, and not run in CI ([.github/workflows/deploy.yml](.github/workflows/deploy.yml) has no eval step).
  - The `none: ['[SOURCES']` check in the prompt-leak case is checked on output *after* the marker filter strips `[SOURCES…]` lines — [scripts/eval.ts:41-43](scripts/eval.ts) — so part of that assertion is vacuous.
- **Accuracy about the owner:** the only accuracy controls are (a) the interviewer's deterministic `validateDraft` that flags non-verbatim quotes and numbers absent from the owner's answers — [src/lib/interviewer.ts:207-222](src/lib/interviewer.ts); (b) human approval in review with flags and the source quote shown — [src/app/admin/review/page.tsx:73-82](src/app/admin/review/page.tsx); (c) the recruiter prompt's "never invent" rules — [src/lib/kb.ts:53-56](src/lib/kb.ts). The admin conversation view shows cited ids only ("Sources: id, id"), not the note text side-by-side — [src/app/admin/links/[id]/page.tsx:55](src/app/admin/links/[id]/page.tsx). There is no answer-level groundedness check, no thumbs-up/down (idea #17 unbuilt — [CLAUDE-IDEAS.md:52-54](CLAUDE-IDEAS.md)), no stale-note flag (idea #18), and no contradiction check between notes and the resume.

### Inferences
- The single highest-leverage addition, both for real quality and for recruiter perception, is an **answer-faithfulness audit**: for each logged answer, an offline judge (Claude, structured output) compares claims to the cited entries/resume and labels supported / unsupported / contradicted; surface this in admin as a "KB accuracy review" queue, and run the same judge in the eval with N samples per case and a tracked score. This directly serves the owner's stated goal of reviewing "what the agent communicates on my behalf".
- Storing `entry_id@version` in citations and keeping an `kb_entry_versions` history table would make each answer reproducible.

### Gaps
- E2E suite was not executed in this audit (needs a production build and browsers); pass status is assumed from CI configuration only.

---

## 5. Operability

### Takeaway
Ops is minimal-but-honest: CI gates deploy on typecheck + unit + e2e, spend is estimated and alerted, notes are backed up weekly. There is no structured logging, metrics, tracing, error tracking, health check, or LLM observability (latency, cache-hit rate, refusal/fallback rate), and docs are owner manuals rather than engineering documentation.

### Cited Findings
- **CI/CD:** one workflow runs on every push/PR: `npm ci`, typecheck, vitest, Playwright; deploy job on `main` migrates Neon then `vercel build/deploy --prebuilt` with production concurrency group — [.github/workflows/deploy.yml:1-62](.github/workflows/deploy.yml). Vercel Git deploys disabled so only tested code ships — [vercel.json:4](vercel.json). Missing: lint, `npm audit`/Dependabot/CodeQL, action pinning by SHA (uses `@v7` tags — lines 18-19), preview deployments for PRs, post-deploy smoke test, eval job.
- **Backups:** weekly markdown export of approved notes to `kb-backup` branch — [.github/workflows/kb-backup.yml](.github/workflows/kb-backup.yml). Links, chat logs, interviews and drafts are not backed up (exporter filters approved only — [src/lib/kb-export.ts:12](src/lib/kb-export.ts)).
- **Cost controls:** price table per model incl. cache read/write; unknown models priced at the highest rate — [src/lib/usage.ts:9-34](src/lib/usage.ts); monthly alert email once per month — [src/lib/usage.ts:47-72](src/lib/usage.ts); usage per kind shown in admin — [src/lib/admin-store.ts:172-182](src/lib/admin-store.ts). Prompt caching of the stable system prompt with volatile time note after the breakpoint — [src/lib/agent.ts:42-48](src/lib/agent.ts); `effort: "low"` for recruiter — [src/lib/agent.ts:55-56](src/lib/agent.ts); `maxOutputTokens: 4000` — [src/lib/agent.ts:9](src/lib/agent.ts). Price table is hard-coded and will drift.
- **Observability:** only `console.error`/`console.log` (11 call sites); README/DEPLOY direct the owner to "Vercel → Logs" — [DEPLOY.md:309](DEPLOY.md). No request IDs, latency or token metrics, cache-hit dashboards, fallback-model tracking (the `modelId` actually served is recorded in `usage_events.model` — [src/app/api/chat/route.ts:111](src/app/api/chat/route.ts) — which is a start), no OpenTelemetry/Sentry/Langfuse-style tracing.
- **Docs inventory:** README (109 lines) is a feature/usage overview; DEPLOY.md (343 lines), LOCAL.md (191), ADMIN.md (152) are "the simple version" step-by-step manuals (`grep '^#'` headings, e.g. "Putting the site online: the simple version" — [DEPLOY.md:1](DEPLOY.md)); CLAUDE.md is AI-agent instructions; AGENTS.md is Next.js boilerplate; CLAUDE-IDEAS.md is a backlog. There is **no ARCHITECTURE.md, no diagram, no ADRs/decision log, no threat model, no screenshots/demo GIF, no "what I learned / trade-offs" section**. The architecture reasoning is real but scattered in code comments and README bullets (e.g. "Deliberately not built: retrieval (RAG)… only past roughly 100K tokens" — [README.md:18-19](README.md)).
- README model statement matches code (`claude-sonnet-5-5`) — [README.md:100](README.md), [src/lib/model.ts:3-6](src/lib/model.ts).

### Inferences
- Adding OpenTelemetry spans (Vercel supports `@vercel/otel`) around the chat route with attributes for tier, tokens, cache read/write, latency-to-first-token, refusal/fallback, and unanswered — plus a small admin "Health" panel — would read as production engineering without much code.

### Gaps
- Did not verify whether Anthropic's `fallbacks: "default"` provider option and Claude "effort" behave as the comments state; taken from code comments only ([src/lib/agent.ts:53-59](src/lib/agent.ts)).

---

## 6. Presentation to recruiters

### Takeaway
The engineering inside is better than the packaging. As shipped, the project is private by design (every path 404s without a signed link; repo private), so a recruiter cannot see it, and the artefacts they *would* see (README, history, doc set) look like an AI-generated personal tool rather than a showcase. The fix is mostly packaging: a public demo persona, an engineering-grade README with diagram, ADRs and a threat model, an eval report, and cleaned history/docs.

### Cited Findings
- Site is invisible without a link: root and unknown paths 404 — [src/app/page.tsx:14-18](src/app/page.tsx), [tests/e2e/view.spec.ts:6](tests/e2e/view.spec.ts); `noindex` everywhere, no robots.txt by design — [CLAUDE.md:42](CLAUDE.md), [next.config.ts:15-16](next.config.ts).
- README opens with what it is and a phase checklist ("What's built (all phases of the plan)") — [README.md:1-19](README.md); it has no screenshots, no architecture diagram, no "why this is hard", no metrics (latency, cost per question, eval pass rate). The cost data exists only in DEPLOY.md ("Roughly 1 to 2 cents per question") — [DEPLOY.md:338](DEPLOY.md).
- Strong, presentable ideas already in the code that are under-sold: tier enforcement by prompt construction rather than model obedience ([CLAUDE.md:9](CLAUDE.md)); scanner-safe single-use magic links ([src/app/admin/auth/[token]/page.tsx:5-7](src/app/admin/auth/[token]/page.tsx)); interviewer agent with verbatim-quote + number provenance checks ([src/lib/interviewer.ts:11-13, 207-222](src/lib/interviewer.ts)); prompt-cache-aware prompt layout ([src/lib/agent.ts:42-48](src/lib/agent.ts)); unanswered-question loop from recruiter chat back to the interviewer ([src/app/api/chat/route.ts:102-105](src/app/api/chat/route.ts), [src/lib/admin-store.ts:61-76](src/lib/admin-store.ts)).
- Repo signals that undercut it: author "Claude" on every commit, one-day history, plan-phase naming, CLAUDE-IDEAS.md emoji voting, Next.js AGENTS.md boilerplate (see §1 citations).

### Inferences
- A recruiter-facing version needs: (1) a public demo deployment with a fictional persona (fixtures already exist in `tests/fixtures/` — [scripts/eval.ts:4-5](scripts/eval.ts)) and a "try a trusted link" button; (2) README restructured as problem → architecture diagram → key decisions → security model → evaluation results → ops/cost → what I'd do next; (3) `docs/adr/` with 5-8 short ADRs (signed links vs accounts, tier-by-construction, no RAG under 100K tokens, PGlite/Neon dual driver, magic link + POST consume, Vercel AI SDK vs raw SDK, markdown KB vs DB); (4) `docs/threat-model.md`; (5) an eval report artefact produced in CI.
- Being candid that it was built with an AI pair-programmer, plus showing the review/eval guardrails around that, is a stronger story than hiding it; but subsequent work should be in small, human-reviewed PRs so history looks like engineering.

### Gaps
- No access to the hiring-market expectations of the owner's target roles; recommendations assume senior/staff SWE or AI-engineering roles.

---

## 7. What to add, remove or consolidate (prioritized)

### Takeaway
Fix the few real bugs first (cheap, credible), then build the accuracy-audit loop (the most differentiating feature and the owner's explicit need), then packaging (public demo + engineering docs), then ops polish. Remove/merge the artefacts that read as AI scaffolding.

### Cited Findings (each recommendation is grounded in the cited issue above)
**P0 — correctness/security fixes (hours)**
1. Owner lock-out: make the sign-in cap per requester and respond identically whether or not an email was sent — issue at [src/lib/admin-auth.ts:64-66](src/lib/admin-auth.ts).
2. Stop backing up trusted/private notes to git, or encrypt the backup; purge `kb-backup` before any repo goes public — [src/lib/kb-export.ts:12](src/lib/kb-export.ts), [.github/workflows/kb-backup.yml](.github/workflows/kb-backup.yml).
3. Treat client aborts separately from model failures and record usage in all cases — [src/app/api/chat/route.ts:85-114](src/app/api/chat/route.ts).
4. Transactions for multi-step writes (switch Neon driver to one that supports them) — [src/lib/admin-store.ts:129-145](src/lib/admin-store.ts), [src/lib/store.ts:46-71](src/lib/store.ts), [src/db/index.ts:57](src/db/index.ts).
5. Durable per-IP limiter (DB or KV) and trustworthy client IP — [src/lib/rate-limit.ts](src/lib/rate-limit.ts).
6. Add CSP, HSTS, Permissions-Policy (microphone=self) — [next.config.ts:17-28](next.config.ts).
7. Make the eval actually assert "decline" and drop the vacuous `[SOURCES` check — [scripts/eval.ts:45-48](scripts/eval.ts).

**P1 — differentiating features**
8. **KB accuracy review / answer audit:** store `entry@version` in citations; keep an entry-version history; an LLM-judge (structured output, offline, admin-triggered or nightly) labels each answer's claims supported/unsupported/contradicted against cited notes + resume; admin queue to fix notes (turns into interviewer questions). Builds on existing `citedEntryIds` ([src/db/schema.ts:77-78](src/db/schema.ts)) and the unanswered queue.
9. Show sources to the visitor ("Based on: resume · Team size at Example Corp") — sources are already parsed in [src/lib/answer-filter.ts:20-27](src/lib/answer-filter.ts) but hidden from recruiters.
10. Eval upgrade: real-notes case set kept private, N samples per case, judge-scored faithfulness, multi-turn injection cases, JSON/Markdown report committed as a CI artefact on prompt/model changes (label-triggered to control cost).
11. Stale-note and contradiction detection (notes vs resume vs each other); retention job for chat logs (ideas #18, #21 — [CLAUDE-IDEAS.md:55-56, 64](CLAUDE-IDEAS.md)).
12. Passkey (WebAuthn) for admin — [CLAUDE-IDEAS.md:60-61](CLAUDE-IDEAS.md).

**P2 — packaging for recruiters**
13. Public demo mode with the fictional fixture persona; engineering README with diagram, decisions, security model, eval results, cost/latency numbers; `docs/adr/`, `docs/threat-model.md`; screenshots/GIF.
14. ESLint + Prettier + `lint` in CI; Dependabot/CodeQL; pin actions by SHA; PR preview deploys; post-deploy smoke test — [.github/workflows/deploy.yml](.github/workflows/deploy.yml).
15. Observability: OTel spans + structured logs with request id, token/cache/latency/fallback metrics; error tracking.

**Remove / consolidate**
16. Delete `CLAUDE-IDEAS.md` (move live items to GitHub Issues/roadmap section) — [CLAUDE-IDEAS.md](CLAUDE-IDEAS.md).
17. Drop or gitignore `AGENTS.md` boilerplate (or fold the one useful line into CLAUDE.md) — [AGENTS.md](AGENTS.md).
18. Merge LOCAL.md/DEPLOY.md/ADMIN.md into `docs/` with an engineering tone (keep a concise runbook); the "simple version" manuals read as end-user docs — [DEPLOY.md:1](DEPLOY.md), [LOCAL.md:1](LOCAL.md), [ADMIN.md:1](ADMIN.md).
19. Retire CLI duplicates of admin features (`link`, `settings`) or reduce to one `admin` CLI; collapse the six `prod:*` aliases into an `--env prod` flag — [scripts/link.ts:1](scripts/link.ts), [package.json](package.json).
20. Make the DB the single KB source of truth; keep markdown only as import/export format; stop auto-approving imports — [src/lib/store.ts:55-62](src/lib/store.ts).
21. Remove `/view` redirect and move test-only helpers out of `src/` — [src/app/view/page.tsx](src/app/view/page.tsx), [src/lib/email.ts:47-53](src/lib/email.ts), [src/db/index.ts:90-93](src/db/index.ts).
22. Centralize duplicated constants/helpers (ERR sentinel, `text()` response, model factory, visibility lists) — see §1.

### Inferences
- Items 1-7 are each small and would be the first things a senior reviewer probes; fixing them converts "nice hobby project" weaknesses into documented, tested decisions.
- Item 8 doubles as the owner's requested "review my KB to ensure what the agent communicates on my behalf is accurate" capability.

### Gaps
- No user/usage data exists (no deployment metrics in repo), so prioritization is by engineering judgment, not observed traffic.
- Memory note for the main session: no relevant user memory was found or used for this audit.
