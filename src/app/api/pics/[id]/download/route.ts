import { db } from "@/lib/db";
import { downloadUrl } from "@/lib/storage";
import { slugify } from "@/lib/util";

export const dynamic = "force-dynamic";

// Redirects to a URL that makes the browser save the picture as a file.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pic = (await db.listPics()).find((p) => p.id === id);
  if (!pic) return new Response("Not found", { status: 404 });
  const ext = pic.url.match(/\.(\w+)$/)?.[1] ?? "jpg";
  const name = `${pic.caption ? slugify(pic.caption) : `photo-${pic.id.slice(0, 8)}`}.${ext}`;
  const url = await downloadUrl(pic.url, name);
  if (!url) return Response.redirect(pic.url, 302);
  return new Response(null, { status: 302, headers: { Location: url } });
}
