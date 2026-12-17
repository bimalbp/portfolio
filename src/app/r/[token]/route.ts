import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { PRIVATE_HEADERS, VIEW_COOKIE, resolveLink, signLink } from "@/lib/links";

export const dynamic = "force-dynamic";

// Entry point of a share link: /r/<token>.
// Valid -> store the token in an HttpOnly cookie and redirect to /view, so the token
// doesn't stay in the address bar or history. Anything else -> a plain 404 that reveals nothing.

export async function GET(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const link = await resolveLink(token);
  if (!link) {
    return new NextResponse("Not found", { status: 404, headers: { ...PRIVATE_HEADERS, "Content-Type": "text/plain" } });
  }
  await db.recordLinkOpen(link.id, new Date().toISOString());

  const res = NextResponse.redirect(new URL("/view", req.url), 303);
  for (const [k, v] of Object.entries(PRIVATE_HEADERS)) res.headers.set(k, v);
  res.cookies.set(VIEW_COOKIE, signLink(link), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // The cookie dies with the link; revocation is checked on every request regardless.
    maxAge: Math.max(1, Math.floor((Date.parse(link.expiresAt) - Date.now()) / 1000)),
  });
  return res;
}
