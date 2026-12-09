"use client";

import { useState } from "react";
import type { GalleryAlbum, GalleryPhoto } from "@/types";
import AddPhotosPanel from "./AddPhotosPanel";
import Lightbox from "./Lightbox";
import {
  PhotoImage,
  cardClass,
  editInputClass,
  moveItem,
  photoCountLabel,
  useDragReorder,
} from "./shared";

type AlbumUpdate = (update: (album: GalleryAlbum) => GalleryAlbum) => void;

export default function AlbumPage({
  album,
  isEditing,
  onChange,
  onDelete,
  onBack,
}: {
  album: GalleryAlbum;
  isEditing: boolean;
  onChange: AlbumUpdate;
  onDelete: () => void;
  onBack: () => void;
}) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const setPhotos = (update: (photos: GalleryPhoto[]) => GalleryPhoto[]) =>
    onChange((a) => ({ ...a, photos: update(a.photos) }));

  const addPhotos = (added: GalleryPhoto[]) => setPhotos((photos) => [...photos, ...added]);
  const movePhoto = (from: number, to: number) => setPhotos((photos) => moveItem(photos, from, to));
  const removePhoto = (id: string) => setPhotos((photos) => photos.filter((p) => p.id !== id));
  const setCaption = (id: string, caption: string) =>
    setPhotos((photos) => photos.map((p) => (p.id === id ? { ...p, caption } : p)));

  const dragProps = useDragReorder(movePhoto);

  return (
    <>
      <button onClick={onBack} className="lwn-link text-xs font-sans mb-3">
        ← All albums
      </button>

      {isEditing ? (
        <AlbumDetailsEditor album={album} onChange={onChange} onDelete={onDelete} />
      ) : (
        <AlbumDetails album={album} />
      )}

      {isEditing && (
        <AddPhotosPanel albumId={album.id} existingPhotos={album.photos} onAddPhotos={addPhotos} />
      )}

      {album.photos.length === 0 ? (
        <div className="p-4 text-xs italic text-[#666] dark:text-[#999] border border-dashed border-[#ccc] dark:border-[#444]">
          No photos in this album yet.
        </div>
      ) : (
        <div className="columns-2 sm:columns-3 gap-2 [&>*]:mb-2">
          {album.photos.map((photo, index) => (
            <figure
              key={photo.id}
              {...(isEditing ? dragProps(index) : {})}
              className={`${cardClass} break-inside-avoid ${isEditing ? "cursor-grab" : ""}`}
            >
              <button
                onClick={() => setLightboxIndex(index)}
                className="block w-full"
                aria-label={`Open photo ${index + 1}`}
              >
                <PhotoImage
                  src={photo.src}
                  width={640}
                  sizes="(min-width: 640px) 33vw, 50vw"
                  alt={photo.caption || `${album.title} — photo ${index + 1}`}
                  className="w-full h-auto block"
                />
              </button>

              {isEditing ? (
                <PhotoEditControls
                  photo={photo}
                  isCover={index === 0}
                  onCaptionChange={(caption) => setCaption(photo.id, caption)}
                  onMakeCover={() => movePhoto(index, 0)}
                  onRemove={() => removePhoto(photo.id)}
                />
              ) : (
                photo.caption && (
                  <figcaption className="px-2 py-1 text-xs italic text-[#555] dark:text-[#aaa]">
                    {photo.caption}
                  </figcaption>
                )
              )}
            </figure>
          ))}
        </div>
      )}

      {lightboxIndex !== null && (
        <Lightbox
          photos={album.photos}
          index={lightboxIndex}
          albumTitle={album.title}
          onIndexChange={setLightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </>
  );
}

function AlbumDetails({ album }: { album: GalleryAlbum }) {
  return (
    <>
      <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#000] dark:text-[#fff] mb-1">
        {album.title}
      </h2>
      <p className="text-xs font-sans text-[#666] dark:text-[#999] mb-1">
        {album.date} · {photoCountLabel(album.photos.length)}
      </p>
      {album.description && (
        <p className="text-sm text-[#333] dark:text-[#ccc] mb-4">{album.description}</p>
      )}
    </>
  );
}

function AlbumDetailsEditor({
  album,
  onChange,
  onDelete,
}: {
  album: GalleryAlbum;
  onChange: AlbumUpdate;
  onDelete: () => void;
}) {
  const setField = (field: "title" | "date" | "description", value: string) =>
    onChange((a) => ({ ...a, [field]: value }));

  return (
    <div className="space-y-2 mb-4 text-sm">
      <input
        value={album.title}
        onChange={(e) => setField("title", e.target.value)}
        placeholder="Album title"
        className={`${editInputClass} w-full text-xl font-serif font-bold`}
      />
      <div className="flex flex-wrap gap-2 items-center text-xs">
        <input
          value={album.date}
          onChange={(e) => setField("date", e.target.value)}
          placeholder="Date"
          className={editInputClass}
        />
        <button onClick={onDelete} className="bg-[#c62828] text-white px-2 py-0.5 rounded-xs ml-auto">
          Delete Album
        </button>
      </div>
      <textarea
        value={album.description || ""}
        onChange={(e) => setField("description", e.target.value)}
        rows={2}
        placeholder="Short description (optional)"
        className={`${editInputClass} w-full`}
      />
    </div>
  );
}

function PhotoEditControls({
  photo,
  isCover,
  onCaptionChange,
  onMakeCover,
  onRemove,
}: {
  photo: GalleryPhoto;
  isCover: boolean;
  onCaptionChange: (caption: string) => void;
  onMakeCover: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="p-1 space-y-1 text-[11px] font-sans">
      <input
        value={photo.caption || ""}
        onChange={(e) => onCaptionChange(e.target.value)}
        placeholder="Caption"
        className={`${editInputClass} w-full`}
      />
      <div className="flex justify-between gap-1">
        <button
          onClick={onMakeCover}
          disabled={isCover}
          className="lwn-link disabled:opacity-40 disabled:no-underline"
        >
          {isCover ? "★ Cover" : "Set as cover"}
        </button>
        <button onClick={onRemove} className="text-[#c62828] font-bold">
          Remove
        </button>
      </div>
    </div>
  );
}
