"use client";

import { useEffect } from "react";
import type { GalleryPhoto } from "@/types";
import { PhotoImage } from "./shared";

export default function Lightbox({
  photos,
  index,
  albumTitle,
  onIndexChange,
  onClose,
}: {
  photos: GalleryPhoto[];
  index: number;
  albumTitle: string;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}) {
  const photo = photos[index];
  const showNext = () => onIndexChange((index + 1) % photos.length);
  const showPrevious = () => onIndexChange((index - 1 + photos.length) % photos.length);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") showNext();
      if (e.key === "ArrowLeft") showPrevious();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  // Stop the page behind the lightbox from scrolling.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  if (!photo) return null;

  const altText = photo.caption || `${albumTitle} — photo ${index + 1}`;
  const stopClick = (e: React.MouseEvent) => e.stopPropagation();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${albumTitle} photo viewer`}
      className="fixed inset-0 z-[100] bg-black/95 flex flex-col"
      onClick={onClose}
    >
      <div className="flex justify-between items-center px-4 py-2 text-xs font-sans text-[#ddd]">
        <span>
          {albumTitle} — {index + 1} / {photos.length}
        </span>
        <div className="flex gap-4">
          <a
            href={photo.src}
            target="_blank"
            rel="noopener noreferrer"
            onClick={stopClick}
            className="underline"
          >
            Open original
          </a>
          <button onClick={onClose}>Close ✕</button>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center gap-2 px-2 min-h-0">
        <ArrowButton label="Previous photo" onClick={showPrevious}>
          ‹
        </ArrowButton>
        <PhotoImage
          key={photo.id}
          src={photo.src}
          width={1600}
          sizes="100vw"
          alt={altText}
          lazy={false}
          onClick={stopClick}
          className="max-h-full max-w-[calc(100%-6rem)] object-contain"
        />
        <ArrowButton label="Next photo" onClick={showNext}>
          ›
        </ArrowButton>
      </div>

      <div className="text-center text-sm italic text-[#ccc] px-4 py-3 min-h-[2.5rem]">
        {photo.caption}
      </div>
    </div>
  );
}

function ArrowButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="text-white text-3xl px-2 py-6 hover:bg-white/10"
    >
      {children}
    </button>
  );
}
