"use client";

/** Uploads an image (presigned S3 PUT on AWS, local route in dev) and returns its public URL. */
export async function uploadImage(file: File): Promise<string> {
  const res = await fetch("/api/admin/upload-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ filename: file.name, contentType: file.type, size: file.size }),
  });
  const data = (await res.json()) as { uploadUrl?: string; publicUrl?: string; error?: string };
  if (!res.ok || !data.uploadUrl || !data.publicUrl) throw new Error(data.error ?? "Upload failed");
  const put = await fetch(data.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
  if (!put.ok) throw new Error("Upload failed");
  return data.publicUrl;
}
