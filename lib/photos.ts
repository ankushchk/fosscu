// Photo URL helpers shared by the gallery UI (browser) and the admin API routes (server).

import type { GalleryConfig } from "@/types";

const DRIVE_IMAGE_BASE = "https://lh3.googleusercontent.com/d/";

export function countPhotos(gallery: GalleryConfig): number {
  return gallery.albums.reduce((total, album) => total + album.photos.length, 0);
}

/**
 * Finds the Google Drive file or folder id in a pasted link, e.g.
 * .../file/d/<id>/view, .../folders/<id>, ...?id=<id>, or a bare id.
 */
export function extractDriveId(input: string): string | null {
  const value = input.trim();
  const fromPath = value.match(/\/(?:file\/d|folders|d)\/([A-Za-z0-9_-]{10,})/);
  const fromQuery = value.match(/[?&]id=([A-Za-z0-9_-]{10,})/);
  const id = fromPath?.[1] ?? fromQuery?.[1];
  if (id) return id;
  return /^[A-Za-z0-9_-]{10,}$/.test(value) ? value : null;
}

/** Direct image URL for a Drive file shared as "Anyone with the link". */
export function driveImageUrl(fileId: string): string {
  return DRIVE_IMAGE_BASE + fileId;
}

/** Turns a pasted link into an image URL, or null if it isn't one. Drive share links are converted. */
export function normalizePhotoSrc(input: string): string | null {
  const value = input.trim();
  if (!value) return null;

  const isDriveLink = /drive\.google\.com|docs\.google\.com|googleusercontent\.com\/d\//.test(value);
  if (isDriveLink) {
    const id = extractDriveId(value);
    return id ? driveImageUrl(id) : null;
  }

  const isUrl = /^https?:\/\//i.test(value) || value.startsWith("/");
  return isUrl ? value : null;
}

const DRIVE_WIDTHS = [320, 640, 960, 1280, 1600]; // Drive won't serve these photos wider than 1600px

function isDriveImage(src: string): boolean {
  return src.startsWith(DRIVE_IMAGE_BASE);
}

/**
 * URL for showing a photo at about `width` pixels wide.
 * Drive resizes on request (`=w640`); other photos were already resized on upload.
 */
export function photoUrl(src: string, width: number): string {
  if (!isDriveImage(src)) return src;
  const withoutSize = src.replace(/=[^/]*$/, "");
  return `${withoutSize}=w${width}`;
}

/**
 * `srcset` so the browser can pick a sharp size for the screen (e.g. 2x on Retina).
 * `urlSuffix` is added to every URL, which lets a failed image be re-requested.
 */
export function photoSrcSet(src: string, urlSuffix = ""): string | undefined {
  if (!isDriveImage(src)) return undefined;
  return DRIVE_WIDTHS.map((w) => `${photoUrl(src, w)}${urlSuffix} ${w}w`).join(", ");
}
