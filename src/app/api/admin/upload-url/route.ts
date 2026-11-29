import { isOwner } from "@/lib/auth";
import { createUpload, isAllowedImage } from "@/lib/storage";

export async function POST(req: Request) {
  if (!(await isOwner())) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { filename, contentType, size } = (await req.json()) as { filename: string; contentType: string; size: number };
  if (!isAllowedImage(contentType)) return Response.json({ error: "Only images are allowed." }, { status: 400 });
  if (size > 15 * 1024 * 1024) return Response.json({ error: "Max 15 MB per image." }, { status: 400 });
  return Response.json(await createUpload(filename, contentType));
}
