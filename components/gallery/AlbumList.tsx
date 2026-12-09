"use client";

import type { GalleryAlbum } from "@/types";
import { PhotoImage, cardClass, photoCountLabel, useDragReorder } from "./shared";

export default function AlbumList({
  albums,
  isEditing,
  onOpenAlbum,
  onMoveAlbum,
}: {
  albums: GalleryAlbum[];
  isEditing: boolean;
  onOpenAlbum: (albumId: string) => void;
  onMoveAlbum: (from: number, to: number) => void;
}) {
  const dragProps = useDragReorder(onMoveAlbum);

  if (albums.length === 0) {
    return (
      <div className="p-4 text-xs italic text-[#666] dark:text-[#999] border border-dashed border-[#ccc] dark:border-[#444]">
        No albums yet.{" "}
        {isEditing
          ? "Click '+ New Album' above, then upload photos or import a Drive folder."
          : "Photos from our next meetup will show up here."}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {albums.map((album, index) => (
        <article
          key={album.id}
          {...(isEditing ? dragProps(index) : {})}
          className={`${cardClass} group`}
        >
          {isEditing && (
            <div className="px-2 py-1 border-b border-dashed border-[#ccc] dark:border-[#333] text-[11px] font-mono cursor-grab">
              ⋮⋮ Drag album #{index + 1}
            </div>
          )}
          <button onClick={() => onOpenAlbum(album.id)} className="block w-full text-left">
            <AlbumCover album={album} />
            <div className="p-3">
              <div className="text-[11px] font-sans uppercase tracking-wider text-[#777] dark:text-[#999]">
                {album.date} · {photoCountLabel(album.photos.length)}
              </div>
              <h3 className="font-serif font-bold text-lg leading-snug text-[#000] dark:text-[#fff] group-hover:underline">
                {album.title}
              </h3>
              {album.description && (
                <p className="text-sm text-[#444] dark:text-[#bbb] mt-1 line-clamp-2">
                  {album.description}
                </p>
              )}
            </div>
          </button>
        </article>
      ))}
    </div>
  );
}

function AlbumCover({ album }: { album: GalleryAlbum }) {
  const cover = album.photos[0];
  return (
    <div className="aspect-[4/3] bg-[#e8e4da] dark:bg-[#222] overflow-hidden border-b border-[#aaa] dark:border-[#444]">
      {cover ? (
        <PhotoImage
          src={cover.src}
          width={640}
          sizes="(min-width: 640px) 50vw, 100vw"
          alt={cover.caption || album.title}
          className="w-full h-full object-cover grayscale-[15%] group-hover:grayscale-0 transition"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-xs italic text-[#777]">
          No photos yet
        </div>
      )}
    </div>
  );
}
