# Bimal Paul — portfolio

Next.js 16 site with a built-in CMS (`/admin`), deployed to AWS with SST.

| Page | What it does |
|---|---|
| `/` | Home: intro, latest Ramblings, pics |
| `/hire-me` | Resume + Claude chat that answers questions about it; export resume + answers (PDF via print, or Markdown) |
| `/ramblings` | Blog (Markdown posts) |
| `/pics` | Photo gallery |
| `/book` | Calendar: visitors see open/blocked slots and book one; when you're signed in you see who booked what |
| `/contact` | Form that emails bimal.paul@gmail.com |
| `/r/<token>` → `/view` | Private resume page, reachable only through a signed, expiring share link you create in **Admin → Links**. Its Claude assistant answers only from your resume and the **Admin → Knowledge** entries that link's tier may see. Never indexed. |
| `/admin` | Sign in to edit everything above, upload images, set availability, block time, cancel bookings, manage knowledge entries and share links |

Light/dark/auto mode and 4 themes (each with its own fonts) are in the ◐ menu.
All content lives in the database, so editing never needs a redeploy.

## Run locally

```bash
npm install
npm run dev
```

Locally, data goes to `.data/db.json`, uploads to `.data/uploads/`, and emails are printed in the terminal.
The admin password is `admin` until you set `ADMIN_PASSWORD_HASH`.
For the chat, put `ANTHROPIC_API_KEY=...` in `.env.local`.
Share links are signed with `LINK_SIGNING_SECRET` (a dev-only key is used locally when it's unset).
Changing that secret revokes every link at once.

## Tests

```bash
npm run test:e2e      # end-to-end user flows, desktop + mobile
npm run test:visual   # screenshot comparison against tests/visual/*-snapshots
```

Both build the site and run it on port 3100 with throwaway data, so they don't touch your dev server or content.
Claude Code runs these automatically through the project agents in `.claude/agents/` (see `CLAUDE.md`).

## Deploy to AWS

You need an AWS account with credentials configured (`aws configure` or SSO).

1. **Domain** (optional but recommended): register one in Route 53 (Console → Route 53 → Registered domains).
   That creates the hosted zone automatically. Then set `DOMAIN` in `sst.config.ts`.
2. **Secrets** (once per stage):
   ```bash
   npx sst secret set AnthropicApiKey sk-ant-... --stage production
   npx sst secret set AdminPasswordHash "$(npm run -s hash-password -- 'choose-a-password')" --stage production
   npx sst secret set SessionSecret "$(openssl rand -hex 32)" --stage production
   npx sst secret set LinkSigningSecret "$(openssl rand -hex 32)" --stage production
   ```
3. **Deploy**: `npm run deploy`
4. **Email (SES)**: new SES accounts are in the *sandbox*: mail can only go to verified addresses.
   - Contact and booking emails go to you, so verifying bimal.paul@gmail.com (SES sends a link on first deploy) is enough.
   - To also send booking confirmations to visitors, request SES production access, then set `SEND_GUEST_EMAILS=true` in the `environment` block.

### What gets created
CloudFront + Lambda (the site), DynamoDB table `Content` (settings, resume, posts, pics, bookings),
S3 bucket `Media` (uploaded images, public-read), SES identity for sending mail.
Rough cost for a personal site: a few dollars a month (Route 53 zone $0.50, domain ~$14/yr for .com) plus Claude API usage.

## Notes
- The chat uses `claude-opus-5-5` at low effort with server-side refusal fallback, and is rate-limited per IP (40 questions/hour).
  Rate limits are per server instance; add AWS WAF if you ever see abuse.
- Private "notes for the chat assistant" (in Admin → Resume) are sent to Claude only, never to the browser.
- Backups: the DynamoDB table has point-in-time recovery on. To undo a mistake, open the table in the AWS console →
  Backups → Restore to point in time. This restores into a *new* table; point `TABLE_NAME` at it (or copy items back).
- Bookings can't be double-booked: DynamoDB slot-lock rows make each reservation atomic.
