# Architecture

> Maintained by the `architecture-keeper` agent (`.claude/agents/architecture-keeper.md`).
> Update this file in the same change as any code that alters what it describes.
> Diagrams are Mermaid; GitHub renders them.

_Last updated: 2026-11-29_

## 1. System overview

```mermaid
flowchart LR
  visitor([Visitor browser])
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
  owner --> cf
  cf --> lambda
  lambda <--> ddb
  lambda -- presigned PUT/GET URLs --> s3
  owner -. uploads image directly .-> s3
  visitor -. loads images .-> s3
  lambda -- chat + resume parsing --> claude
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

  subgraph admin[Owner CMS · src/app/admin]
    login["/admin/login"]
    dash["(dash)/ Site · Resume · Posts · Pics · Calendar"]
    actions["actions.ts<br/>server actions"]
  end

  subgraph api[Route handlers · src/app/api]
    chat["/api/chat"]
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
  end

  hire --> chat
  book --> slots & bookapi
  contact --> contactapi
  pics --> dl
  dash --> actions & upload & parse
  pages --> db
  actions --> db & auth & storage
  chat & parse --> claude[[Claude API]]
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

Local dev stores the same shapes in `.data/db.json`. Types: `src/lib/types.ts`.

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
  A->>L: stream (server-side refusal fallback)
  L-->>A: text deltas
  A-->>C: streamed text (errors prefixed \0ERR:)
  C->>C: store in sessionStorage
  V->>C: Export → /hire-me/export (print to PDF or Markdown; error replies excluded)
```

### Resume import (admin)

Owner uploads PDF/DOCX/TXT → `/api/admin/parse-resume` (owner only) → PDF sent as a document block, DOCX converted with `mammoth` → Claude structured output (Zod schema mirroring `Resume`) → editor is filled → nothing saved until the owner clicks **Save resume**.

## 5. Cross-cutting

- **Content updates need no redeploy:** every page is rendered per request (`dynamic = "force-dynamic"`), and server actions call `revalidatePath`.
- **Auth:** one owner. Password → scrypt hash compare → HS256 JWT in an httpOnly cookie (7 days). Admin pages are guarded in `admin/(dash)/layout.tsx`; every action and admin API checks again.
- **Privacy:** `agentNotes` is never sent to the browser (only to Claude). The public slots API never returns booking details.
- **Abuse limits:** per-IP limits on chat, contact, booking and login (`src/lib/util.ts`); off on the test server via `DISABLE_RATE_LIMIT`.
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
- `npm run test:visual` — 20 screenshots × desktop/mobile; baselines in `tests/visual/pages.spec.ts-snapshots/` (macOS-rendered).
