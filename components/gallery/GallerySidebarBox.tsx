"use client";

import type { GalleryConfig } from "@/types";
import { PhotoImage } from "./shared";

/** Sidebar box with four thumbnails from the newest album that has photos. */
export default function GallerySidebarBox({
  gallery,
  onOpenGallery,
}: {
  gallery: GalleryConfig;
  onOpenGallery: () => void;
}) {
  const latestAlbum = gallery.albums.find((a) => a.photos.length > 0);
  if (!latestAlbum) return null;

  return (
    <div className="lwn-sidebar-box">
      <div className="lwn-sidebar-title">FROM THE PHOTO DESK</div>
      <div className="lwn-sidebar-body">
        <button onClick={onOpenGallery} className="block w-full text-left group">
          <div className="grid grid-cols-2 gap-1 mb-1">
            {latestAlbum.photos.slice(0, 4).map((photo, index) => (
              <PhotoImage
                key={photo.id}
                src={photo.src}
                width={320}
                sizes="(min-width: 768px) 110px, 50vw"
                alt={photo.caption || `${latestAlbum.title} — photo ${index + 1}`}
                className="w-full aspect-square object-cover border border-[#aaa] dark:border-[#444]"
              />
            ))}
          </div>
          <span className="lwn-link text-xs group-hover:underline">{latestAlbum.title} →</span>
        </button>
      </div>
    </div>
  );
}
