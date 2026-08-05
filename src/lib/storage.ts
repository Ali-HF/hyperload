import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

// ------------------------------------------------------------------
// Media storage: any S3-compatible bucket (AWS S3, Cloudflare R2,
// MinIO, Backblaze B2…). When credentials are absent (local dev) we
// fall back to writing files under ./public/uploads so the app works
// with zero external services.
// ------------------------------------------------------------------

let client: S3Client | null = null;

function s3(): S3Client | null {
  if (!process.env.S3_ACCESS_KEY_ID || !process.env.S3_BUCKET) return null;
  if (client) return client;
  client = new S3Client({
    region: process.env.S3_REGION ?? "auto",
    endpoint: process.env.S3_ENDPOINT || undefined,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "",
    },
    forcePathStyle: true, // required for MinIO / most S3-compatible servers
  });
  return client;
}

export function s3Configured(): boolean {
  return s3() !== null;
}

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
};

export function extensionFor(mimeType: string): string {
  return EXT_BY_MIME[mimeType] ?? (mimeType.startsWith("video/") ? "mp4" : "bin");
}

/**
 * Upload a file. `scope` groups uploads (e.g. "progress-photos", "form-videos").
 * Returns { url, key } where url is publicly retrievable.
 */
export async function uploadFile(opts: {
  userId: string;
  scope: string;
  body: Buffer | Uint8Array;
  mimeType: string;
}): Promise<{ url: string; key: string }> {
  const { userId, scope, body, mimeType } = opts;
  const ext = extensionFor(mimeType);
  const key = `users/${userId}/${scope}/${new Date().toISOString().slice(0, 10)}-${randomUUID()}.${ext}`;

  const store = s3();
  if (store) {
    await store.send(
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
        Body: body,
        ContentType: mimeType,
      }),
    );
    const base = (process.env.S3_PUBLIC_URL ?? "").replace(/\/$/, "");
    const url = base ? `${base}/${key}` : key;
    return { url, key };
  }

  // Local fallback (development only).
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(path.dirname(path.join(dir, key)), { recursive: true });
  await writeFile(path.join(dir, key), body);
  return { url: `/uploads/${key}`, key };
}

/** Maximum accepted upload size, in bytes (25 MB — videos). */
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

// SVG and HTML-like types are explicitly rejected: they can carry scripts
// and would be served inline, creating a stored-XSS surface.
const BLOCKED_MIME = new Set(["image/svg+xml", "text/html", "application/xhtml+xml"]);
const ALLOWED_PREFIXES = ["image/", "video/"];
export function isAllowedMime(mimeType: string): boolean {
  if (!mimeType || BLOCKED_MIME.has(mimeType.toLowerCase())) return false;
  return ALLOWED_PREFIXES.some((p) => mimeType.toLowerCase().startsWith(p));
}

/** Remove a stored object (S3 or local fallback). Returns false if already gone. */
export async function deleteFile(key: string): Promise<boolean> {
  const store = s3();
  if (store) {
    try {
      await store.send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }));
      return true;
    } catch {
      return false;
    }
  }
  try {
    const { rm } = await import("fs/promises");
    await rm(path.join(process.cwd(), "public", "uploads", key), { force: true });
    return true;
  } catch {
    return false;
  }
}
