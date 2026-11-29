import fs from "node:fs";
import path from "node:path";
import type { Booking, Pic, Post } from "../types";
import { type Database, type DocKey, SlotTakenError, overlaps } from "./types";

// Development driver: one JSON file under .data/. Not for production use.

type Shape = {
  docs: Partial<Record<DocKey, unknown>>;
  posts: Post[];
  pics: Pic[];
  bookings: Booking[];
};

const file = path.join(process.cwd(), process.env.DATA_DIR ?? ".data", "db.json");

function load(): Shape {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as Shape;
  } catch {
    return { docs: {}, posts: [], pics: [], bookings: [] };
  }
}

function save(data: Shape) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file);
}

function mutate(fn: (d: Shape) => void) {
  const d = load();
  fn(d);
  save(d);
}

export const localDb: Database = {
  async getDoc<T>(key: DocKey) {
    return (load().docs[key] as T) ?? null;
  },
  async putDoc(key, value) {
    mutate((d) => {
      d.docs[key] = value;
    });
  },

  async listPosts() {
    return load().posts;
  },
  async getPost(id) {
    return load().posts.find((p) => p.id === id) ?? null;
  },
  async putPost(post) {
    mutate((d) => {
      d.posts = [...d.posts.filter((p) => p.id !== post.id), post];
    });
  },
  async deletePost(id) {
    mutate((d) => {
      d.posts = d.posts.filter((p) => p.id !== id);
    });
  },

  async listPics() {
    return load().pics;
  },
  async putPic(pic) {
    mutate((d) => {
      d.pics = [...d.pics.filter((p) => p.id !== pic.id), pic];
    });
  },
  async deletePic(id) {
    mutate((d) => {
      d.pics = d.pics.filter((p) => p.id !== id);
    });
  },

  async listBookings(fromISO, toISO) {
    const from = Date.parse(fromISO);
    const to = Date.parse(toISO);
    return load()
      .bookings.filter((b) => Date.parse(b.start) >= from && Date.parse(b.start) < to)
      .sort((a, b) => a.start.localeCompare(b.start));
  },
  async createBooking(booking, exclusive) {
    mutate((d) => {
      if (exclusive && d.bookings.some((b) => overlaps(b, booking))) throw new SlotTakenError();
      d.bookings.push(booking);
    });
  },
  async deleteBooking(booking) {
    mutate((d) => {
      d.bookings = d.bookings.filter((b) => b.id !== booking.id);
    });
  },
};
