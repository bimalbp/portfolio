import type { Booking, KbEntry, LinkChatLog, Pic, Post, ShareLink } from "../types";

export class SlotTakenError extends Error {
  constructor() {
    super("That time was just taken. Please pick another slot.");
  }
}

export type DocKey = "settings" | "resume" | "availability";

export interface Database {
  getDoc<T>(key: DocKey): Promise<T | null>;
  putDoc<T>(key: DocKey, value: T): Promise<void>;

  listPosts(): Promise<Post[]>;
  getPost(id: string): Promise<Post | null>;
  putPost(post: Post): Promise<void>;
  deletePost(id: string): Promise<void>;

  listPics(): Promise<Pic[]>;
  putPic(pic: Pic): Promise<void>;
  deletePic(id: string): Promise<void>;

  /** Bookings and blocks whose start falls in [fromISO, toISO). */
  listBookings(fromISO: string, toISO: string): Promise<Booking[]>;
  /**
   * Insert a booking. When `exclusive` is true the write fails with SlotTakenError
   * if any existing booking or block overlaps it (atomic in DynamoDB via slot locks).
   */
  createBooking(booking: Booking, exclusive: boolean): Promise<void>;
  deleteBooking(booking: Booking): Promise<void>;

  listKb(): Promise<KbEntry[]>;
  putKb(entry: KbEntry): Promise<void>;
  deleteKb(id: string): Promise<void>;

  listLinks(): Promise<ShareLink[]>;
  getLink(id: string): Promise<ShareLink | null>;
  putLink(link: ShareLink): Promise<void>;
  /** Bumps openCount and lastOpenedAt (and sets firstOpenedAt once). No-op if the link is gone. */
  recordLinkOpen(id: string, atISO: string): Promise<void>;
  /** Sets revokedAt (keeps the first value). Touches no other field, so it can't undo a concurrent open. */
  revokeLink(id: string, atISO: string): Promise<void>;

  addChatLog(log: LinkChatLog): Promise<void>;
  /** Questions asked through one link, oldest first. */
  listChatLogs(linkId: string): Promise<LinkChatLog[]>;
}

/** Lock grain for preventing double-booking. Booking starts/ends are aligned to this. */
export const LOCK_MINUTES = 15;

export function lockKeys(b: Pick<Booking, "start" | "end">): string[] {
  const keys: string[] = [];
  const step = LOCK_MINUTES * 60_000;
  for (let t = Date.parse(b.start); t < Date.parse(b.end); t += step) {
    keys.push(new Date(t).toISOString());
  }
  return keys;
}

export function overlaps(a: { start: string; end: string }, b: { start: string; end: string }) {
  return Date.parse(a.start) < Date.parse(b.end) && Date.parse(b.start) < Date.parse(a.end);
}
