import "server-only";
import { ValidationError } from "@/core/errors/app-error";
import { logger } from "@/core/logger";

/**
 * Uploads images to a public Supabase Storage bucket over the Storage REST
 * API. Runs on the server only: the service-role key never reaches a browser.
 *
 * Env:
 *   SUPABASE_URL               https://<project-ref>.supabase.co
 *   SUPABASE_SERVICE_ROLE_KEY  Project settings → API keys → service_role / secret key
 *   SUPABASE_PHOTO_BUCKET      optional, defaults to "mentor-photos"
 */

const ALLOWED: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
export const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

function config() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_PHOTO_BUCKET || "mentor-photos";
  if (!url || !key) {
    throw new ValidationError("Photo uploads aren't set up yet. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to the server environment.", {
      photo: ["Uploads not configured"],
    });
  }
  return { url, key, bucket };
}

const headers = (key: string) => ({ Authorization: `Bearer ${key}`, apikey: key });

async function ensureBucket(url: string, key: string, bucket: string) {
  const res = await fetch(`${url}/storage/v1/bucket`, {
    method: "POST",
    headers: { ...headers(key), "Content-Type": "application/json" },
    body: JSON.stringify({
      id: bucket,
      name: bucket,
      public: true,
      file_size_limit: MAX_PHOTO_BYTES,
      allowed_mime_types: Object.keys(ALLOWED),
    }),
  });
  // 409/400 "already exists" is fine.
  if (!res.ok && res.status !== 409 && res.status !== 400) {
    throw new Error(`Could not create storage bucket (${res.status}): ${await res.text()}`);
  }
}

/** Validates and uploads an image. Returns its public URL. */
export async function uploadPublicImage(file: File, folder: string): Promise<string> {
  const ext = ALLOWED[file.type];
  if (!ext) throw new ValidationError("Use a JPG, PNG or WebP image.", { photo: ["Unsupported image type"] });
  if (file.size > MAX_PHOTO_BYTES) throw new ValidationError("That image is over 3 MB.", { photo: ["Image too large"] });

  const { url, key, bucket } = config();
  const path = `${folder.replace(/[^a-z0-9-]/gi, "")}/${crypto.randomUUID()}.${ext}`;
  const body = Buffer.from(await file.arrayBuffer());

  const put = () =>
    fetch(`${url}/storage/v1/object/${bucket}/${path}`, {
      method: "POST",
      headers: { ...headers(key), "Content-Type": file.type, "Cache-Control": "max-age=31536000", "x-upsert": "false" },
      body,
    });

  let res = await put();
  if (!res.ok && (res.status === 404 || res.status === 400) && /bucket/i.test(await res.clone().text())) {
    await ensureBucket(url, key, bucket);
    res = await put();
  }
  if (!res.ok) {
    logger.error("photo upload failed", { status: res.status, body: await res.text() });
    throw new ValidationError("The photo couldn't be uploaded. Try again.", { photo: ["Upload failed"] });
  }

  return `${url}/storage/v1/object/public/${bucket}/${path}`;
}

/** True when the URL points into our own bucket (safe to delete). */
export function isOwnPhoto(publicUrl: string | null | undefined): boolean {
  const base = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  return !!publicUrl && !!base && publicUrl.startsWith(`${base}/storage/v1/object/public/`);
}

/** Best-effort removal of a replaced photo. Never throws. */
export async function deletePublicImage(publicUrl: string): Promise<void> {
  try {
    const { url, key } = config();
    const prefix = `${url}/storage/v1/object/public/`;
    if (!publicUrl.startsWith(prefix)) return;
    const [bucket, ...rest] = publicUrl.slice(prefix.length).split("/");
    await fetch(`${url}/storage/v1/object/${bucket}/${rest.join("/")}`, { method: "DELETE", headers: headers(key) });
  } catch (error) {
    logger.warn("photo delete failed", { error });
  }
}
