"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkPassword, endSession, requireOwner, startSession } from "@/lib/auth";
import { isValidZone } from "@/lib/availability";
import { db, getPosts } from "@/lib/db";
import { LOCK_MINUTES } from "@/lib/db/types";
import { deleteUpload } from "@/lib/storage";
import { DEFAULT_LINK_DAYS } from "@/lib/links";
import type { Availability, Booking, KbEntry, LinkTier, Post, Resume, ShareLink, SiteSettings, Visibility, Weekday } from "@/lib/types";
import { clientIp, rateLimit, slugify } from "@/lib/util";
import { headers } from "next/headers";

export type ActionState = { ok?: boolean; error?: string; message?: string } | undefined;

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const refreshAll = () => revalidatePath("/", "layout");

// ---------- Auth ----------

export async function login(_prev: ActionState, form: FormData): Promise<ActionState> {
  const ip = clientIp(await headers());
  if (!rateLimit(`login:${ip}`, 10, 15 * 60_000)) return { error: "Too many attempts. Wait a few minutes." };
  if (!checkPassword(str(form, "password"))) return { error: "Wrong password." };
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/");
}

// ---------- Site settings ----------

export async function saveSettings(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireOwner();
  const links = str(form, "links")
    .split("\n")
    .map((l) => l.split("|").map((x) => x.trim()))
    .filter(([label, url]) => label && url && /^(https?:|mailto:)/.test(url))
    .map(([label, url]) => ({ label, url }));
  const settings: SiteSettings = {
    name: str(form, "name") || "Bimal Paul",
    tagline: str(form, "tagline"),
    intro: str(form, "intro"),
    heroImage: str(form, "heroImage") || undefined,
    location: str(form, "location"),
    links,
  };
  await db.putDoc("settings", settings);
  refreshAll();
  return { ok: true, message: "Saved." };
}

// ---------- Resume ----------

export async function saveResume(resume: Resume): Promise<ActionState> {
  await requireOwner();
  if (!resume?.name) return { error: "Name is required." };
  const clean: Resume = {
    name: resume.name.trim(),
    headline: resume.headline?.trim() ?? "",
    email: resume.email?.trim() ?? "",
    location: resume.location?.trim() ?? "",
    summary: resume.summary?.trim() ?? "",
    agentNotes: resume.agentNotes?.trim() ?? "",
    experience: (resume.experience ?? [])
      .filter((j) => j.role || j.org)
      .map((j) => ({ ...j, bullets: j.bullets.map((b) => b.trim()).filter(Boolean) })),
    education: (resume.education ?? []).filter((e) => e.school || e.degree),
    skills: (resume.skills ?? [])
      .filter((s) => s.group)
      .map((s) => ({ group: s.group, items: s.items.map((i) => i.trim()).filter(Boolean) })),
    extras: (resume.extras ?? [])
      .filter((s) => s.title.trim())
      .map((s) => ({ title: s.title.trim(), items: s.items.map((i) => i.trim()).filter(Boolean) })),
  };
  await db.putDoc("resume", clean);
  refreshAll();
  return { ok: true, message: "Resume saved." };
}

// ---------- Posts ----------

export async function savePost(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireOwner();
  const id = str(form, "id") || crypto.randomUUID();
  const title = str(form, "title");
  if (!title) return { error: "Title is required." };
  const slug = slugify(str(form, "slug") || title);
  const all = await getPosts({ includeDrafts: true });
  if (all.some((p) => p.slug === slug && p.id !== id)) return { error: `Another post already uses the URL "${slug}".` };
  const existing = await db.getPost(id);
  const now = new Date().toISOString();
  const body = str(form, "body");
  const post: Post = {
    id,
    slug,
    title,
    excerpt: str(form, "excerpt") || body.replace(/[#*_`>\[\]()!-]/g, "").slice(0, 160),
    body,
    coverImage: str(form, "coverImage") || undefined,
    tags: str(form, "tags")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    published: form.get("published") === "on",
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await db.putPost(post);
  // Saving anything marks the install as configured, so the starter post stops showing.
  if (!(await db.getDoc("settings"))) await db.putDoc("settings", (await import("@/lib/seed")).defaultSettings);
  refreshAll();
  if (!existing) redirect(`/admin/posts/${id}?saved=1`);
  return { ok: true, message: post.published ? "Published." : "Draft saved." };
}

export async function deletePost(form: FormData) {
  await requireOwner();
  await db.deletePost(str(form, "id"));
  refreshAll();
  redirect("/admin/posts");
}

// ---------- Pics ----------

export async function addPic(url: string, caption: string): Promise<ActionState> {
  await requireOwner();
  if (!url) return { error: "Missing image." };
  await db.putPic({ id: crypto.randomUUID(), url, caption: caption.slice(0, 300), createdAt: new Date().toISOString() });
  refreshAll();
  return { ok: true };
}

export async function updatePicCaption(form: FormData) {
  await requireOwner();
  const pics = await db.listPics();
  const pic = pics.find((p) => p.id === str(form, "id"));
  if (pic) await db.putPic({ ...pic, caption: str(form, "caption").slice(0, 300) });
  refreshAll();
}

export async function deletePic(form: FormData) {
  await requireOwner();
  const pics = await db.listPics();
  const pic = pics.find((p) => p.id === str(form, "id"));
  if (!pic) return;
  await db.deletePic(pic.id);
  await deleteUpload(pic.url).catch(() => {});
  refreshAll();
}

// ---------- Calendar ----------

const DAYS: Weekday[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const HHMM = /^([01]\d|2[0-3]):(00|15|30|45)$/;

export async function saveAvailability(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireOwner();
  const timezone = str(form, "timezone");
  if (!isValidZone(timezone)) return { error: `"${timezone}" isn't a valid time zone (e.g. America/New_York).` };
  const slotMinutes = Number(form.get("slotMinutes"));
  if (![15, 30, 45, 60, 90].includes(slotMinutes)) return { error: "Slot length must be 15, 30, 45, 60 or 90 minutes." };
  const weekly = {} as Availability["weekly"];
  for (const d of DAYS) {
    // Format: "09:00-12:00, 13:00-17:00"
    const raw = str(form, `day_${d}`);
    weekly[d] = [];
    if (!raw) continue;
    for (const part of raw.split(",").map((p) => p.trim()).filter(Boolean)) {
      const [start, end] = part.split("-").map((x) => x.trim());
      if (!HHMM.test(start) || !HHMM.test(end) || start >= end) {
        return { error: `${d.toUpperCase()}: "${part}" should look like 09:00-17:00 (quarter hours).` };
      }
      weekly[d].push({ start, end });
    }
  }
  const av: Availability = {
    timezone,
    slotMinutes,
    bookingWindowDays: Math.min(90, Math.max(1, Number(form.get("bookingWindowDays")) || 21)),
    minNoticeHours: Math.min(168, Math.max(0, Number(form.get("minNoticeHours")) || 0)),
    weekly,
  };
  await db.putDoc("availability", av);
  refreshAll();
  return { ok: true, message: "Availability saved." };
}

export async function blockTime(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireOwner();
  // Values arrive as UTC ISO strings computed in the browser from the owner's local inputs.
  const start = Date.parse(str(form, "start"));
  const end = Date.parse(str(form, "end"));
  if (isNaN(start) || isNaN(end) || end <= start) return { error: "End must be after start." };
  const step = LOCK_MINUTES * 60_000;
  const s = Math.floor(start / step) * step;
  const e = Math.ceil(end / step) * step;
  if (e - s > 31 * 86_400_000) return { error: "Blocks can be at most 31 days." };
  const booking: Booking = {
    id: crypto.randomUUID(),
    start: new Date(s).toISOString(),
    end: new Date(e).toISOString(),
    kind: "block",
    name: str(form, "label") || "Busy",
    createdAt: new Date().toISOString(),
  };
  await db.createBooking(booking, false);
  refreshAll();
  return { ok: true, message: "Time blocked." };
}

export async function cancelBooking(form: FormData) {
  await requireOwner();
  const start = str(form, "start");
  const id = str(form, "id");
  const t = Date.parse(start);
  const list = await db.listBookings(new Date(t - 1000).toISOString(), new Date(t + 1000).toISOString());
  const b = list.find((x) => x.id === id);
  if (b) await db.deleteBooking(b);
  refreshAll();
}

// ---------- Knowledge base (recruiter agent on /view) ----------

const VISIBILITIES: Visibility[] = ["public", "trusted", "private"];

export async function saveKbEntry(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireOwner();
  const topic = str(form, "topic").slice(0, 200);
  const body = str(form, "body");
  const visibility = str(form, "visibility") as Visibility;
  if (!topic) return { error: "Topic is required." };
  if (!body) return { error: "Write the answer." };
  if (body.length > 20_000) return { error: "Keep an entry under 20,000 characters; split it into several." };
  if (!VISIBILITIES.includes(visibility)) return { error: "Pick who can see this entry." };
  const id = str(form, "id") || crypto.randomUUID();
  const existing = (await db.listKb()).find((e) => e.id === id);
  if (str(form, "id") && !existing) return { error: "That entry no longer exists." };
  const now = new Date().toISOString();
  const entry: KbEntry = {
    id,
    topic,
    role: str(form, "role").slice(0, 200),
    body,
    visibility,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await db.putKb(entry);
  revalidatePath("/admin/knowledge");
  return { ok: true, message: existing ? "Entry saved." : "Entry added." };
}

export async function deleteKbEntry(form: FormData) {
  await requireOwner();
  await db.deleteKb(str(form, "id"));
  revalidatePath("/admin/knowledge");
}

// ---------- Share links ----------

export async function createLink(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireOwner();
  const label = str(form, "label").slice(0, 100);
  const tier = str(form, "tier") as LinkTier;
  const rawDays = str(form, "days");
  const days = rawDays === "" ? DEFAULT_LINK_DAYS : Number(rawDays);
  if (!label) return { error: "Say who the link is for." };
  if (tier !== "public" && tier !== "trusted") return { error: "Pick a tier." };
  if (!Number.isInteger(days) || days < 1 || days > 90) return { error: "Expiry must be 1 to 90 days." };
  const now = new Date();
  const link: ShareLink = {
    id: crypto.randomUUID(),
    label,
    tier,
    expiresAt: new Date(now.getTime() + days * 86_400_000).toISOString(),
    createdAt: now.toISOString(),
    openCount: 0,
  };
  await db.putLink(link);
  revalidatePath("/admin/links");
  return { ok: true, message: "Link created. Copy it from the list below." };
}

export async function revokeLink(form: FormData) {
  await requireOwner();
  await db.revokeLink(str(form, "id"), new Date().toISOString());
  revalidatePath("/admin/links");
}
