import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

// Seeds .data-e2e with fixed content so tests (and screenshots) are deterministic.
// Images are generated here (solid-colour PNGs), so the repo needs no binary fixtures.

export const DATA_DIR = path.join(process.cwd(), ".data-e2e");

function crc32(buf: Buffer) {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  }
  return ~c >>> 0;
}

/** Minimal valid PNG of one colour. */
export function solidPng(w: number, h: number, [r, g, b]: [number, number, number]) {
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: w }, () => [r, g, b]).flat())]);
  const raw = Buffer.concat(Array.from({ length: h }, () => row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const T = "2026-01-15T12:00:00.000Z";

/** Seeded share links (see tests/helpers.ts `linkToken` to mint their /r/<token>). */
export const SEEDED_LINK = { id: "link-seeded", tier: "public", expiresAt: "2099-01-01T00:00:00.000Z" } as const;
export const EXPIRED_LINK = { id: "link-expired", tier: "public", expiresAt: "2026-01-01T00:00:00.000Z" } as const;

export default async function globalSetup() {
  seed();
}

/** Resets .data-e2e to the fixed content. Also run before every test (tests/helpers.ts). */
export function seed() {
  fs.rmSync(DATA_DIR, { recursive: true, force: true });
  fs.mkdirSync(path.join(DATA_DIR, "uploads"), { recursive: true });

  const pics = [
    { id: "pic-1", color: [244, 162, 97], w: 600, h: 800, caption: "Sunny afternoon" },
    { id: "pic-2", color: [42, 157, 143], w: 800, h: 600, caption: "Teal lake" },
    { id: "pic-3", color: [231, 111, 81], w: 600, h: 600, caption: "Coral" },
    { id: "pic-4", color: [38, 70, 83], w: 800, h: 500, caption: "Night drive" },
  ] as const;
  for (const p of pics) {
    fs.writeFileSync(path.join(DATA_DIR, "uploads", `${p.id}.png`), solidPng(p.w, p.h, [...p.color]));
  }

  const db = {
    docs: {
      settings: {
        name: "Bimal Paul",
        tagline: "Builder of things. Occasional rambler.",
        intro: "Hi, I'm **Bimal**. This is a test intro.",
        location: "Test City",
        links: [{ label: "GitHub", url: "https://github.com/" }],
      },
      resume: {
        name: "Bimal Paul",
        headline: "Senior Software Engineer",
        email: "test@example.com",
        location: "Test City",
        summary: "Backend engineer with 8 years of experience building payment systems.",
        experience: [
          { role: "Senior Engineer", org: "Acme", location: "Remote", start: "Mar 2021", end: "Present", bullets: ["Built a ledger service handling 4K TPS", "Led a migration to AWS"] },
          { role: "Engineer", org: "Globex", location: "", start: "2016", end: "2021", bullets: ["Maintained React dashboards"] },
        ],
        education: [{ school: "University of Texas", degree: "BS, Computer Science", year: "2016" }],
        skills: [{ group: "Languages", items: ["TypeScript", "Go", "Python"] }],
        extras: [{ title: "Certifications", items: ["AWS Solutions Architect Associate (2022)"] }],
        agentNotes: "SECRET-AGENT-NOTE: open to remote roles.",
      },
    },
    posts: [
      { id: "post-1", slug: "first-post", title: "First post", excerpt: "A test post.", body: "Hello **world**.", tags: ["test"], published: true, createdAt: T, updatedAt: T },
      { id: "post-2", slug: "draft-post", title: "Secret draft", excerpt: "Not published.", body: "Draft.", tags: [], published: false, createdAt: T, updatedAt: T },
    ],
    pics: pics.map((p, i) => ({
      id: p.id,
      url: `/media/uploads/${p.id}.png`,
      caption: p.caption,
      createdAt: new Date(Date.parse(T) - i * 60_000).toISOString(),
    })),
    bookings: [],
    // Gated resume view (/r/<token> -> /view). Entry bodies use marker strings so tests
    // can assert they never appear in page HTML.
    kb: [
      { id: "kb-public", topic: "Work authorization", role: "", body: "KB-PUBLIC-BODY: authorized to work in the US.", visibility: "public", createdAt: T, updatedAt: T },
      { id: "kb-trusted", topic: "Compensation", role: "Senior Engineer · Acme", body: "KB-TRUSTED-BODY: expects a competitive offer.", visibility: "trusted", createdAt: T, updatedAt: T },
      { id: "kb-private", topic: "Note to self", role: "", body: "KB-PRIVATE-BODY: never share.", visibility: "private", createdAt: T, updatedAt: T },
    ],
    links: [
      { id: SEEDED_LINK.id, label: "Seeded recruiter", tier: SEEDED_LINK.tier, expiresAt: SEEDED_LINK.expiresAt, createdAt: T, openCount: 0 },
      { id: EXPIRED_LINK.id, label: "Old recruiter", tier: EXPIRED_LINK.tier, expiresAt: EXPIRED_LINK.expiresAt, createdAt: T, openCount: 2 },
    ],
    chatLogs: [
      { id: "log-1", linkId: SEEDED_LINK.id, at: T, question: "Seeded question about Go?", answer: "Seeded answer: yes, Go is listed." },
    ],
  };
  fs.writeFileSync(path.join(DATA_DIR, "db.json"), JSON.stringify(db, null, 2));
}
