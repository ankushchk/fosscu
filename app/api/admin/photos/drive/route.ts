import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { driveImageUrl, extractDriveId } from "@/lib/photos";

// Lists the images in a public Google Drive folder so an admin can import
// them into an album. Photos stay on Drive; nothing is copied.

const IMAGE_FILE = /\.(jpe?g|png|webp|gif|avif|heic)$/i;

/** POST { url: "<drive folder link>" } → { folderTitle, photos, subfolders } */
export async function POST(request: Request) {
  if (!(await getAdminSession())) {
    return error("Unauthorized. Please log in as admin.", 401);
  }

  const body = (await request.json().catch(() => ({}))) as { url?: string };
  const folderId = extractDriveId(body.url || "");
  if (!folderId) {
    return error("That doesn't look like a Google Drive folder link.", 400);
  }

  let html: string;
  try {
    html = await fetchFolderPage(folderId);
  } catch (err) {
    const reason = err instanceof Error ? err.message : "network error";
    return error(`Could not read the folder (${reason}). Is it shared as "Anyone with the link"?`, 502);
  }

  const listing = parseFolderPage(html);
  if (!listing.folderTitle && listing.photos.length === 0 && listing.subfolders.length === 0) {
    return error('No files found. Make sure the folder is shared as "Anyone with the link".', 404);
  }
  return NextResponse.json(listing);
}

// Drive's embedded folder view is a plain HTML page that needs no API key.
async function fetchFolderPage(folderId: string): Promise<string> {
  const res = await fetch(
    `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}`,
    { cache: "no-store", signal: AbortSignal.timeout(10_000) }
  );
  if (!res.ok) throw new Error(`Drive responded ${res.status}`);
  return res.text();
}

function parseFolderPage(html: string) {
  const folderTitle = decodeHtml(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "");
  const photos: { src: string; name: string }[] = [];
  const subfolders: { id: string; name: string }[] = [];
  const seenNames = new Set<string>();

  // Each entry is a link to /file/d/<id> or /drive/folders/<id>, followed by its name.
  const entryPattern =
    /<a href="https:\/\/drive\.google\.com\/(file\/d|drive\/folders)\/([A-Za-z0-9_-]+)[^"]*"[\s\S]*?class="flip-entry-title">([^<]*)</g;

  for (const [, kind, id, rawName] of html.matchAll(entryPattern)) {
    const name = decodeHtml(rawName);

    if (kind === "drive/folders") {
      subfolders.push({ id, name });
    } else if (IMAGE_FILE.test(name) && !seenNames.has(name)) {
      // Drive allows several files with the same name; they're usually re-uploads.
      seenNames.add(name);
      photos.push({ src: driveImageUrl(id), name });
    }
  }

  return { folderTitle, photos, subfolders };
}

function decodeHtml(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}
