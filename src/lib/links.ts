import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";
import type { LinkTier, ShareLink } from "./types";

// Signed share links for the gated resume view.
//
// Token = base64url(JSON {l: linkId, t: tier, e: expiry seconds}) + "." + base64url(HMAC-SHA256).
// The signature is checked first (cheap, no DB), then the LINK row must exist, match the
// payload, be unrevoked and unexpired, so any link can be revoked before it expires.
// LINK_SIGNING_SECRET signs; LINK_SIGNING_SECRET_PREVIOUS (optional) still verifies, for rotation.

export const VIEW_COOKIE = "view_link";
export const DEFAULT_LINK_DAYS = 7;

function secrets(): string[] {
  const current = process.env.LINK_SIGNING_SECRET;
  if (!current) {
    if (process.env.NODE_ENV === "production") throw new Error("LINK_SIGNING_SECRET is not set");
    return ["dev-only-link-secret-change-me-dev-only-link-secret"];
  }
  return [current, process.env.LINK_SIGNING_SECRET_PREVIOUS].filter((s): s is string => !!s);
}

const b64 = (b: Buffer | string) => Buffer.from(b).toString("base64url");
const mac = (payload: string, secret: string) => createHmac("sha256", secret).update(payload).digest();

export function signLink(link: Pick<ShareLink, "id" | "tier" | "expiresAt">): string {
  const payload = b64(JSON.stringify({ l: link.id, t: link.tier, e: Math.floor(Date.parse(link.expiresAt) / 1000) }));
  return `${payload}.${b64(mac(payload, secrets()[0]))}`;
}

type Payload = { l: string; t: LinkTier; e: number };

/** Signature and expiry only. Returns the payload, or null if the token is altered or expired. */
export function verifyToken(token: string): Payload | null {
  if (typeof token !== "string" || token.length > 512) return null;
  const [payload, sig, extra] = token.split(".");
  if (!payload || !sig || extra !== undefined) return null;
  const given = Buffer.from(sig, "base64url");
  const valid = secrets().some((s) => {
    const expected = mac(payload, s);
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
  if (!valid) return null;
  try {
    const p = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Payload;
    if (typeof p.l !== "string" || (p.t !== "public" && p.t !== "trusted") || typeof p.e !== "number") return null;
    if (p.e * 1000 <= Date.now()) return null;
    return p;
  } catch {
    return null;
  }
}

export function isLinkActive(link: ShareLink, now = Date.now()) {
  return !link.revokedAt && Date.parse(link.expiresAt) > now;
}

/** Full check: signature, expiry, and a matching, unrevoked LINK row. */
export async function resolveLink(token: string | undefined): Promise<ShareLink | null> {
  if (!token) return null;
  const p = verifyToken(token);
  if (!p) return null;
  const link = await db.getLink(p.l);
  if (!link || !isLinkActive(link)) return null;
  // The row is the source of truth; the payload must agree with it.
  if (link.tier !== p.t || Math.floor(Date.parse(link.expiresAt) / 1000) !== p.e) return null;
  return link;
}

/** The share link the current visitor opened, from the HttpOnly cookie, or null. */
export async function currentViewerLink(): Promise<ShareLink | null> {
  return resolveLink((await cookies()).get(VIEW_COOKIE)?.value);
}

/** Headers that keep the gated pages out of search engines and keep tokens out of Referer. */
export const PRIVATE_HEADERS = {
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Referrer-Policy": "no-referrer",
  "Cache-Control": "no-store",
} as const;
