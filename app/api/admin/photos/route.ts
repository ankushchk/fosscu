import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { MAX_PHOTO_BYTES, isAllowedPhotoType, storePhoto } from "@/lib/photo-storage";

/** POST multipart form { file, albumId } → { src, storedIn }. One photo per request. */
export async function POST(request: Request) {
  if (!(await getAdminSession())) {
    return error("Unauthorized. Please log in as admin.", 401);
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const albumId = String(form?.get("albumId") || "misc");

  if (!(file instanceof File)) {
    return error("No file provided.", 400);
  }
  if (!isAllowedPhotoType(file.type)) {
    return error(`Unsupported image type: ${file.type || "unknown"}`, 415);
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return error("Image is larger than 4 MB after resizing.", 413);
  }

  try {
    return NextResponse.json(await storePhoto(file, albumId));
  } catch (err) {
    return error(err instanceof Error ? err.message : "Upload failed.", 500);
  }
}

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}
