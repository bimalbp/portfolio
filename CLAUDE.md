# Portfolio site: notes for Claude

Bimal Paul's personal site: Next.js 16 (App Router, TypeScript), a built-in CMS at `/admin`, deployed to AWS with SST.
How it fits together: **[ARCHITECTURE.md](ARCHITECTURE.md)**. Setup and deploy: **[README.md](README.md)**.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Local site on :3000 (data in `.data/`, emails printed to the console, admin password `admin`) |
| `npm run typecheck` | TypeScript check |
| `npm run test:e2e` | Playwright end-to-end tests, desktop + mobile (own server on :3100, own data) |
| `npm run test:visual` | Visual regression screenshots vs committed baselines |
| `npm run test:visual:update` | Refresh baselines; only for intended visual changes |
| `npm run deploy` | Deploy to AWS (needs AWS credentials + SST secrets) |

## Required workflow after every change

When you finish any change to the code, run these four project agents **before** reporting the work as done or committing. Launch them in parallel in a single message (they're independent):

1. **`code-reviewer`**: reviews the diff for bugs, auth/privacy/security problems. Read-only.
2. **`architecture-keeper`**: updates `ARCHITECTURE.md` diagrams and text to match the change.
3. **`e2e-tester`**: runs `npm run test:e2e`, adds or updates tests for new behaviour.
4. **`visual-tester`**: runs `npm run test:visual`, judges each screenshot diff, and refreshes baselines only for intended changes.

Then:
- Fix every real issue the reviewer or testers report, and re-run the agents that cover what you changed, until the review is clean and both suites are green.
- In your summary to the user, include each agent's result (verdict, pass counts, baselines changed, architecture sections updated).
- Skip the agents only for changes that touch no code (e.g. README wording), and say you skipped them.
- When everything is clean, run `.claude/hooks/require-agents.sh --mark-reviewed`. A Stop hook (`.claude/settings.json`) blocks finishing a turn once whenever code under `src/`, `tests/` or the config files differs from the last reviewed state, as a reminder to run the agents.

## Rules for this codebase

- **Never call the real Claude API from tests.** Mock `/api/chat` with `page.route`. Manual checks against the real API are fine but cost money; keep them few.
- **Privacy:** `Resume.agentNotes` never reaches the browser; booking details are owner-only. Admin routes and actions must check the owner session.
- **Both data drivers:** any `Database` change goes in both `src/lib/db/local.ts` and `src/lib/db/dynamo.ts`.
- **Mobile first:** check layouts at 375px; inputs need linked labels.
- **Claude model:** `claude-opus-5-5` with server-side refusal fallback; see `src/app/api/chat/route.ts` and `src/app/api/admin/parse-resume/route.ts`.
- **Secrets** live in `.env.local` (git-ignored) locally and SST secrets on AWS. Never commit them.
