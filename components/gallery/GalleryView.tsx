"use client";

import { useState } from "react";
import type { GalleryAlbum, GalleryConfig } from "@/types";
import { countPhotos } from "@/lib/photos";
import AlbumList from "./AlbumList";
import AlbumPage from "./AlbumPage";
import { editButtonClass, editInputClass, moveItem, newId } from "./shared";

/** The "Photo Gallery" view: a list of albums, or one album when it is open. */
export default function GalleryView({
  gallery,
  isEditing,
  onChange,
}: {
  gallery: GalleryConfig;
  isEditing: boolean;
  onChange: (update: (gallery: GalleryConfig) => GalleryConfig) => void;
}) {
  const [openAlbumId, setOpenAlbumId] = useState<string | null>(null);
  const openAlbum = gallery.albums.find((a) => a.id === openAlbumId);

  const setAlbums = (update: (albums: GalleryAlbum[]) => GalleryAlbum[]) =>
    onChange((g) => ({ ...g, albums: update(g.albums) }));

  function showAlbum(albumId: string | null) {
    setOpenAlbumId(albumId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function createAlbum() {
    const album: GalleryAlbum = {
      id: newId("album"),
      title: "New Album",
      date: new Date().toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
      description: "",
      photos: [],
    };
    setAlbums((albums) => [album, ...albums]);
    showAlbum(album.id);
  }

  function deleteAlbum(album: GalleryAlbum) {
    const confirmed =
      album.photos.length === 0 ||
      window.confirm(`Delete "${album.title}" and its ${album.photos.length} photos from the gallery?`);
    if (!confirmed) return;

    setAlbums((albums) => albums.filter((a) => a.id !== album.id));
    showAlbum(null);
  }

  return (
    <section className="lwn-view">
      <div className="bg-[#f0ede6] dark:bg-[#1a1a1a] border-y border-[#333] dark:border-[#555] px-3 py-1 mb-4 flex justify-between items-center text-xs font-sans gap-2">
        <span className="font-bold uppercase tracking-wider">Photo Desk // Club Gallery</span>
        <div className="flex items-center gap-2">
          {isEditing && (
            <button onClick={createAlbum} className={editButtonClass}>
              + New Album
            </button>
          )}
          <span>
            {gallery.albums.length} albums · {countPhotos(gallery)} photos
          </span>
        </div>
      </div>

      {openAlbum ? (
        <AlbumPage
          key={openAlbum.id}
          album={openAlbum}
          isEditing={isEditing}
          onChange={(update) =>
            setAlbums((albums) => albums.map((a) => (a.id === openAlbum.id ? update(a) : a)))
          }
          onDelete={() => deleteAlbum(openAlbum)}
          onBack={() => showAlbum(null)}
        />
      ) : (
        <>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#000] dark:text-[#fff] mb-1">
            Photo Gallery
          </h2>
          <p className="text-xs font-sans text-[#666] dark:text-[#999] mb-5 pb-2 border-b border-[#ccc] dark:border-[#333]">
            {isEditing ? (
              <input
                value={gallery.subtitle}
                onChange={(e) => onChange((g) => ({ ...g, subtitle: e.target.value }))}
                className={`${editInputClass} w-full`}
              />
            ) : (
              gallery.subtitle
            )}
          </p>
          <AlbumList
            albums={gallery.albums}
            isEditing={isEditing}
            onOpenAlbum={showAlbum}
            onMoveAlbum={(from, to) => setAlbums((albums) => moveItem(albums, from, to))}
          />
        </>
      )}
    </section>
  );
}
