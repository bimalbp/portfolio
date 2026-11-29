import "server-only";
import { defaultAvailability, defaultPosts, defaultResume, defaultSettings } from "../seed";
import type { Availability, Post, Resume, SiteSettings } from "../types";
import { dynamoDb } from "./dynamo";
import { localDb } from "./local";
import type { Database } from "./types";

export { SlotTakenError } from "./types";

/** DynamoDB when TABLE_NAME is set (on AWS), otherwise a local JSON file. */
export const db: Database = process.env.TABLE_NAME ? dynamoDb : localDb;

export async function getSettings(): Promise<SiteSettings> {
  return { ...defaultSettings, ...((await db.getDoc<SiteSettings>("settings")) ?? {}) };
}

export async function getResume(): Promise<Resume> {
  return { ...defaultResume, ...((await db.getDoc<Resume>("resume")) ?? {}) };
}

export async function getAvailability(): Promise<Availability> {
  return { ...defaultAvailability, ...((await db.getDoc<Availability>("availability")) ?? {}) };
}

/** All posts, newest first. Seeds a welcome post the first time. */
export async function getPosts(opts: { includeDrafts?: boolean } = {}): Promise<Post[]> {
  let posts = await db.listPosts();
  if (posts.length === 0 && !(await db.getDoc("settings"))) {
    // Fresh install: show the starter post until the owner saves anything.
    posts = defaultPosts();
  }
  return posts
    .filter((p) => opts.includeDrafts || p.published)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  return (await getPosts()).find((p) => p.slug === slug) ?? null;
}

export async function getPics() {
  return (await db.listPics()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
