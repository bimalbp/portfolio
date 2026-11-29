import fs from "node:fs";
import path from "node:path";
import { LOCAL_UPLOAD_DIR } from "@/lib/storage";

// Serves locally uploaded images in development. On AWS images come from S3.

const TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
};

export async function GET(req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const file = path.join(LOCAL_UPLOAD_DIR, path.basename(key.join("/")));
  if (!fs.existsSync(file)) return new Response("Not found", { status: 404 });
  const download = new URL(req.url).searchParams.get("download");
  const headers: Record<string, string> = {
    "Content-Type": TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream",
    "Cache-Control": "public, max-age=31536000, immutable",
  };
  if (download) headers["Content-Disposition"] = `attachment; filename="${download.replace(/[^\w.-]/g, "_")}"`;
  return new Response(fs.readFileSync(file), { headers });
}
