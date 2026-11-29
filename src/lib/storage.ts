import "server-only";
import fs from "node:fs";
import path from "node:path";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// Image uploads. On AWS the browser PUTs straight to S3 with a presigned URL
// (avoids Lambda payload limits); locally it PUTs to /api/admin/upload-local.

const Bucket = process.env.BUCKET_NAME;
const s3 = Bucket ? new S3Client({}) : null;
// DATA_DIR lets tests use their own folder (see playwright.config.ts).
export const LOCAL_UPLOAD_DIR = path.join(process.cwd(), process.env.DATA_DIR ?? ".data", "uploads");

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]);

export function isAllowedImage(contentType: string) {
  return ALLOWED.has(contentType);
}

export async function createUpload(filename: string, contentType: string) {
  const ext = (path.extname(filename) || ".jpg").toLowerCase().replace(/[^.a-z0-9]/g, "");
  const key = `uploads/${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`;
  if (s3 && Bucket) {
    const uploadUrl = await getSignedUrl(
      s3,
      new PutObjectCommand({ Bucket, Key: key, ContentType: contentType }),
      { expiresIn: 300 },
    );
    const base = process.env.MEDIA_BASE_URL ?? `https://${Bucket}.s3.amazonaws.com`;
    return { uploadUrl, publicUrl: `${base}/${key}` };
  }
  return {
    uploadUrl: `/api/admin/upload-local?key=${encodeURIComponent(key)}`,
    publicUrl: `/media/${key}`,
  };
}

/** A URL that downloads the image as a file (attachment) instead of opening it. */
export async function downloadUrl(publicUrl: string, filename: string): Promise<string | null> {
  const key = publicUrl.match(/(uploads\/[\w.-]+)$/)?.[1];
  if (!key) return null;
  if (s3 && Bucket) {
    return getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket,
        Key: key,
        ResponseContentDisposition: `attachment; filename="${filename.replace(/[^\w.-]/g, "_")}"`,
      }),
      { expiresIn: 300 },
    );
  }
  return `/media/${key}?download=${encodeURIComponent(filename)}`;
}

export async function deleteUpload(publicUrl: string) {
  const key = publicUrl.match(/(uploads\/[\w.-]+)$/)?.[1];
  if (!key) return;
  if (s3 && Bucket) {
    await s3.send(new DeleteObjectCommand({ Bucket, Key: key }));
  } else {
    fs.rmSync(path.join(LOCAL_UPLOAD_DIR, path.basename(key)), { force: true });
  }
}
