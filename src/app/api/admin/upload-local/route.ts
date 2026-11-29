import fs from "node:fs";
import path from "node:path";
import { isOwner } from "@/lib/auth";
import { LOCAL_UPLOAD_DIR } from "@/lib/storage";

// Development stand-in for an S3 presigned PUT.
export async function PUT(req: Request) {
  if (process.env.BUCKET_NAME) return new Response("Not available", { status: 404 });
  if (!(await isOwner())) return new Response("Unauthorized", { status: 401 });
  const key = new URL(req.url).searchParams.get("key") ?? "";
  if (!/^uploads\/[\w.-]+$/.test(key)) return new Response("Bad key", { status: 400 });
  fs.mkdirSync(LOCAL_UPLOAD_DIR, { recursive: true });
  fs.writeFileSync(path.join(LOCAL_UPLOAD_DIR, path.basename(key)), Buffer.from(await req.arrayBuffer()));
  return new Response(null, { status: 204 });
}
