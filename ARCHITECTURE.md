# Architecture

> Maintained by the `architecture-keeper` agent (`.claude/agents/architecture-keeper.md`).
> Update this file in the same change as any code that alters what it describes.
> Diagrams are Mermaid; GitHub renders them.

_Last updated: 2026-12-17_

## 1. System overview

```mermaid
flowchart LR
  visitor([Visitor browser])
  recruiter([Recruiter browser<br/>holds a share link])
  owner([Owner browser<br/>signed in])

  subgraph aws[AWS · deployed by SST · sst.config.ts]
    cf[CloudFront CDN]
    lambda[Lambda<br/>Next.js 16 server]
    ddb[(DynamoDB<br/>table Content)]
    s3[(S3 bucket Media<br/>public-read images)]
    ses[SES email]
  end

  claude[[Claude API<br/>claude-opus-5-5]]
  gmail[(Owner inbox<br/>bimal.paul@gmail.com)]

  visitor --> cf
  recruiter -- "/r/token → /view" --> cf
  owner --> cf
  cf --> lambda
  lambda <--> ddb
  lambda -- presigned PUT/GET URLs --> s3
  owner -. uploads image directly .-> s3
  visitor -. loads images .-> s3
  lambda -- "chat, recruiter chat + resume parsing" --> claude
  lambda -- contact + booking mail --> ses --> gmail
```

**Local development** swaps every AWS service for a local stand-in, chosen by environment variables:

| Concern | On AWS (env set by `sst.config.ts`) | Locally (env unset) |
|---|---|---|
| Content database | DynamoDB (`TABLE_NAME`) | `.data/db.json` (`DATA_DIR` overrides the folder) |
| Images | S3 presigned upload (`BUCKET_NAME`, `MEDIA_BASE_URL`) | `.data/uploads/`, served by `/media/[...key]` |
| Email | SES (`EMAIL_FROM`) | printed to the server console |
| Admin password | `ADMIN_PASSWORD_HASH` secret | `admin` (dev only) |
| Claude | `ANTHROPIC_API_KEY` secret | `.env.local` |
| Share-link signing | `LINK_SIGNING_SECRET` (SST secret `LinkSigningSecret`); optional `LINK_SIGNING_SECRET_PREVIOUS` still verifies old links during rotation (not set by `sst.config.ts`) | built-in dev-only secret (production throws if unset) |

## 2. Code map

```mermaid
flowchart TB
  subgraph pages[Public pages · src/app]
    home["/ (page.tsx)"]
    hire["/hire-me<br/>ResumeChat · export/ExportTools"]
    ramb["/ramblings, /ramblings/[slug]"]
    pics["/pics · PicsView<br/>grid · slideshow · lightbox"]
    book["/book · BookingCalendar"]
    contact["/contact · ContactForm"]
  end

  subgraph gated["Gated resume view · noindex, no-referrer"]
    rlink["/r/[token]<br/>route.ts"]
    view["/view<br/>ResumeView + ResumeChat"]
  end

  subgraph admin[Owner CMS · src/app/admin]
    login["/admin/login"]
    dash["(dash)/ Site · Resume · Knowledge · Links · Posts · Pics · Calendar"]
    actions["actions.ts<br/>server actions"]
  end

  subgraph api[Route handlers · src/app/api]
    chat["/api/chat"]
    viewchat["/api/view/chat"]
    parse["/api/admin/parse-resume"]
    slots["/api/slots"]
    bookapi["/api/book"]
    contactapi["/api/contact"]
    upload["/api/admin/upload-url<br/>/api/admin/upload-local"]
    dl["/api/pics/[id]/download"]
  end

  subgraph lib[src/lib]
    db["db/index.ts → dynamo.ts | local.ts"]
    auth["auth.ts<br/>scrypt + JWT cookie"]
    storage["storage.ts<br/>S3 | local files"]
    mail["mail.ts<br/>SES | console"]
    avail["availability.ts<br/>slot generation"]
    themes["themes.ts + globals.css"]
    claudelib["claude.ts<br/>parseMessages · streamAnswer"]
    links["links.ts<br/>HMAC sign/verify · view_link cookie"]
    kb["kb.ts<br/>entriesForTier · recruiterPrompt"]
  end

  hire --> chat
  rlink --> links
  view --> links & viewchat
  viewchat --> links & kb & claudelib & db
  links --> db
  dash --> links
  book --> slots & bookapi
  contact --> contactapi
  pics --> dl
  dash --> actions & upload & parse
  pages --> db
  actions --> db & auth & storage
  chat --> claudelib
  claudelib & parse --> claude[[Claude API]]
  slots & bookapi --> avail & db
  bookapi & contactapi --> mail
  upload & dl --> storage
  admin --> auth
```

## 3. Data model (single DynamoDB table, `pk` / `sk`)

| pk | sk | Holds |
|---|---|---|
| `DOC` | `settings` · `resume` · `availability` | Site settings, resume (incl. private `agentNotes`, `extras` sections), weekly hours |
| `POST` | `<id>` | Blog post (Markdown body, `published` flag) |
| `PIC` | `<id>` | Picture URL + caption |
| `BOOKING` | `<startISO>#<id>` | Visitor booking or owner block (`kind`) |
| `SLOT` | `<15-min ISO start>` | Lock rows that make visitor bookings atomic (no double-booking) |
| `KB` | `<id>` | Knowledge-base entry for the recruiter chat: `topic`, optional `role`, Markdown `body`, `visibility` (`public` · `trusted` · `private`) |
| `LINK` | `<id>` | Share link: `label` (who it was sent to), `tier` (`public` · `trusted`), `expiresAt`, `revokedAt?`, open stats (`openCount`, `firstOpenedAt`, `lastOpenedAt`) |
| `CHATLOG` | `<linkId>#<atISO>#<id>` | One question + answer asked through a share link (answer capped at 8,000 chars); owner only |

Local dev stores the same shapes in `.data/db.json` (`kb`, `links`, `chatLogs` arrays for the new records). Types: `src/lib/types.ts`.

## 4. Key flows

### Booking a slot

```mermaid
sequenceDiagram
  participant V as Visitor
  participant B as /book (BookingCalendar)
  participant S as /api/slots
  participant K as /api/book
  participant D as DynamoDB
  participant M as SES
  V->>B: open page
  B->>S: GET week range
  S->>D: list bookings
  S-->>B: slots (free/busy only; details only if owner cookie)
  V->>B: pick slot + details
  B->>K: POST start, name, email, topic
  K->>K: slot must be on the schedule and free
  K->>D: TransactWrite booking + SLOT locks (fails if taken)
  K->>M: email owner (reply-to visitor)
  K-->>B: booked
```

### Resume chat and export

```mermaid
sequenceDiagram
  participant V as Visitor
  participant C as ResumeChat
  participant A as /api/chat
  participant L as Claude (opus-5-5, low effort)
  V->>C: question
  C->>A: successful Q&A history + new question
  A->>A: system prompt = public resume + private agentNotes
  A->>L: stream via src/lib/claude.ts (server-side refusal fallback)
  L-->>A: text deltas, a max_tokens stop appends a cut-short note
  A-->>C: streamed text (errors prefixed \0ERR:)
  C->>C: store in sessionStorage
  V->>C: Export → /hire-me/export (print to PDF or Markdown, error replies excluded)
```

### Share link and recruiter chat

The owner creates a link at `/admin/links` (label, tier, 1 to 90 days, default 7) and copies `/r/<token>`; knowledge entries are written at `/admin/knowledge`. Token = base64url payload `{linkId, tier, expiry}` + `.` + HMAC-SHA256 signature (`src/lib/links.ts`).

```mermaid
sequenceDiagram
  participant R as Recruiter
  participant T as /r/[token]
  participant P as /view
  participant A as /api/view/chat
  participant D as DynamoDB
  participant L as Claude (opus-5-5, low effort)
  R->>T: GET /r/token
  T->>T: verify HMAC (current or previous secret) + expiry
  T->>D: get LINK row (must exist, be unrevoked, unexpired, match tier + expiry)
  alt invalid
    T-->>R: 404 Not found
  else valid
    T->>D: recordLinkOpen (openCount, first/lastOpenedAt)
    T-->>R: 303 to /view + HttpOnly view_link cookie (lives until link expiry)
  end
  R->>P: GET /view
  P->>D: re-check link from cookie (404 if invalid)
  P-->>R: resume + chat (no export, notice that questions are saved)
  R->>A: POST Q&A history + new question
  A->>D: re-check link from cookie (401 if invalid)
  A->>A: rate limit per IP and per link
  A->>D: get resume + list KB
  A->>A: prompt = resume without agentNotes + KB entries allowed by tier (never private)
  A->>L: stream via src/lib/claude.ts
  L-->>A: text deltas, a max_tokens stop appends a cut-short note
  A-->>R: streamed text (errors prefixed \0ERR:)
  A->>D: on success, put CHATLOG row before closing the stream
```

The owner reads each link's status, open stats and logged questions at `/admin/links`, and can revoke a link: `Database.revokeLink` sets only `revokedAt` in place (Dynamo `UpdateCommand` with `if_not_exists`, so a second revoke keeps the first time and never overwrites open stats written concurrently); it is checked on every request. The page notes that open counts include email scanners and chat link previews, which fetch links before a person clicks them.

### Resume import (admin)

Owner uploads PDF/DOCX/TXT → `/api/admin/parse-resume` (owner only) → PDF sent as a document block, DOCX converted with `mammoth` → Claude structured output (Zod schema mirroring `Resume`) → editor is filled → nothing saved until the owner clicks **Save resume**.

## 5. Cross-cutting

- **Content updates need no redeploy:** every page is rendered per request (`dynamic = "force-dynamic"`), and server actions call `revalidatePath`.
- **Auth:** one owner. Password → scrypt hash compare → HS256 JWT in an httpOnly cookie (7 days). Admin pages are guarded in `admin/(dash)/layout.tsx`; every action and admin API checks again.
- **Privacy:** `agentNotes` is never sent to the browser; `/api/chat` sends it to Claude, `/api/view/chat` does not. The public slots API never returns booking details.
- **Gated view:** `/r/*`, `/view` and `/api/view/*` get `X-Robots-Tag: noindex` and `Referrer-Policy: no-referrer` from `next.config.ts` (the route handlers also add `Cache-Control: no-store`); `/view` metadata also sets `robots` noindex. The token moves from the URL into the HttpOnly `view_link` cookie on first open. KB visibility is enforced by what goes into the prompt, not by instructions to the model: `public` links get `public` entries, `trusted` links get `public` + `trusted`, `private` entries never reach Claude. Link labels, open stats and chat logs are owner-only. Rotating `LinkSigningSecret` invalidates every link not covered by `LINK_SIGNING_SECRET_PREVIOUS`.
- **Abuse limits:** per-IP limits on chat, contact, booking and login, plus per-IP and per-link limits on the recruiter chat (`src/lib/util.ts`); off on the test server via `DISABLE_RATE_LIMIT`.
- **Themes:** four themes in `src/lib/themes.ts`: `aurora` (default), `citrus`, `lagoon`, `noir`. `data-theme` (palette + fonts) and `data-mode` (light/dark) on `<html>`, set before first paint by an inline script that falls back to the default if the saved theme id is unknown. CSS variables in `globals.css`, including shared tokens (`--grad`, `--glow-1/2`, `--bw`, `--shadow-hover`, `--head-weight`, `--head-track`, `--surface-solid`). Only the default theme's fonts are preloaded (`next/font` in `layout.tsx`); the rest load when picked.
- **Backups:** DynamoDB point-in-time recovery (35 days). S3 images are not versioned.

## 6. Testing

```mermaid
flowchart LR
  pw[Playwright] -->|builds into .next-e2e| srv[next start :3100]
  srv --> data[(.data-e2e<br/>reseeded before every test)]
  pw --> e2e[tests/e2e<br/>desktop + mobile]
  pw --> vis[tests/visual<br/>screenshots vs baselines]
```

- `npm run test:e2e` — user flows; `/api/chat` is mocked (no Claude cost).
- `tests/e2e/view.spec.ts` covers share links: knowledge and link admin (and their sign-in guard), create link → `/view` → question (chat mocked) → owner sees the logged question, tampered/expired/foreign-signed/garbage tokens → 404, missing cookie → `/view` 404 and chat 401, bad chat body → 400, and revoking a link while a visitor has it open.
- `tests/e2e/kb-prompt.spec.ts` unit-tests tier filtering in `src/lib/kb.ts` (`entriesForTier` + `recruiterPrompt`) without a browser: `public` prompts hold only public entries, `trusted` adds trusted ones, `private` never appears, unknown visibility values are dropped, and entry text cannot close its own entry tag.
- Share links: the test server gets a fixed `LINK_SIGNING_SECRET` (`E2E_LINK_SECRET` in `playwright.config.ts`); the seed adds a valid and an expired link, one KB entry per visibility (with marker bodies) and a chat log; `linkToken()` in `tests/helpers.ts` mints `/r/<token>` values the way `src/lib/links.ts` does.
- `npm run test:visual` — 20 screenshots × desktop/mobile; baselines in `tests/visual/pages.spec.ts-snapshots/` (macOS-rendered).
