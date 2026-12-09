import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getSupabaseConfig, getSupabaseHeaders } from "./content";

export const PHOTO_BUCKET = "fossc-photos";

// Vercel rejects request bodies over 4.5 MB. The browser resizes photos
// before upload, so real uploads are far smaller than this.
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

const EXTENSION_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export function isAllowedPhotoType(mimeType: string): boolean {
  return mimeType in EXTENSION_BY_TYPE;
}

export type StoredPhoto = { src: string; storedIn: "supabase" | "local" };

/**
 * Saves an uploaded photo and returns its public URL.
 * Uses Supabase Storage when configured; otherwise, in local dev only,
 * writes to public/uploads/photos.
 */
export async function storePhoto(file: File, albumId: string): Promise<StoredPhoto> {
  const extension = EXTENSION_BY_TYPE[file.type];
  if (!extension) throw new Error(`Unsupported image type: ${file.type || "unknown"}`);

  const folder = toSafeFolderName(albumId);
  const fileName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${extension}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  if (getSupabaseConfig().enabled) {
    const src = await uploadToSupabase(`albums/${folder}/${fileName}`, bytes, file.type);
    return { src, storedIn: "supabase" };
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Photo uploads in production need Supabase Storage. Set the Supabase env vars, or add photos by Drive link instead."
    );
  }

  const src = saveToPublicFolder(folder, fileName, bytes);
  return { src, storedIn: "local" };
}

async function uploadToSupabase(objectPath: string, bytes: Buffer, mimeType: string): Promise<string> {
  // The anon key can't write to Storage, so require the service role key.
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Photo uploads need SUPABASE_SERVICE_ROLE_KEY.");
  }

  const { url, key } = getSupabaseConfig();
  const res = await fetch(`${url}/storage/v1/object/${PHOTO_BUCKET}/${objectPath}`, {
    method: "POST",
    headers: {
      ...getSupabaseHeaders(key),
      "Content-Type": mimeType,
      "Cache-Control": "31536000",
    },
    body: new Uint8Array(bytes),
    signal: AbortSignal.timeout(20_000),
  });

  if (!res.ok) {
    throw new Error(
      `Supabase Storage upload failed (${res.status}): ${await res.text()}. ` +
        "Has supabase/schema.sql been run?"
    );
  }

  return `${url}/storage/v1/object/public/${PHOTO_BUCKET}/${objectPath}`;
}

function saveToPublicFolder(folder: string, fileName: string, bytes: Buffer): string {
  const dir = path.join(process.cwd(), "public", "uploads", "photos", folder);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, fileName), bytes);
  return `/uploads/photos/${folder}/${fileName}`;
}

function toSafeFolderName(value: string): string {
  const safe = value
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return safe || "misc";
}
