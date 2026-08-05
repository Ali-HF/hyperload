import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isAllowedMime, MAX_UPLOAD_BYTES, uploadFile } from "@/lib/storage";
import { jsonError } from "@/lib/utils";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);
  const userId = session.user.id;

  // 30 uploads per hour per user.
  if (!rateLimit(`upload:${userId}`, 30, 60 * 60 * 1000)) {
    return jsonError("Too many uploads. Please try again later.", 429);
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return jsonError("Expected multipart form data", 400);
  }

  const file = form.get("file");
  const type = String(form.get("type") ?? "progressPhoto");
  const note = String(form.get("note") ?? "").slice(0, 500);

  if (!(file instanceof File)) return jsonError("Missing file", 400);
  if (!["progressPhoto", "formVideo"].includes(type)) return jsonError("Invalid media type", 400);

  const mimeType = file.type;
  if (!isAllowedMime(mimeType)) {
    return jsonError("Only image and video files are allowed", 400);
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return jsonError("File exceeds the 25 MB limit", 413);
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const { url, key } = await uploadFile({
    userId,
    scope: type === "progressPhoto" ? "progress-photos" : "form-videos",
    body: bytes,
    mimeType,
  });

  const media = await prisma.media.create({
    data: {
      userId,
      type,
      url,
      key,
      mimeType,
      sizeBytes: file.size,
      note: note || null,
      date: new Date(),
    },
  });

  return Response.json({ media }, { status: 201 });
}
