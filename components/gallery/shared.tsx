"use client";

import { useState } from "react";
import { photoSrcSet, photoUrl } from "@/lib/photos";

export const editInputClass =
  "bg-[#fffef2] dark:bg-[#1e1e14] border border-dashed border-[#b58900] dark:border-[#856700] px-1.5 py-0.5 rounded-xs focus:outline-none focus:border-solid";

export const editButtonClass =
  "bg-[#b58900] text-black font-bold px-2 py-0.5 rounded-xs disabled:opacity-50";

export const cardClass =
  "border border-[#aaa] dark:border-[#444] bg-[#fdfdfc] dark:bg-[#151515]";

export function newId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 6);
  return `${prefix}-${Date.now().toString(36)}-${random}`;
}

export function photoCountLabel(count: number): string {
  return `${count} photo${count === 1 ? "" : "s"}`;
}

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to) return list;
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

/** HTML5 drag-and-drop for reordering a list. Spread `dragProps(index)` on each item. */
export function useDragReorder(onMove: (from: number, to: number) => void) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  return (index: number) => ({
    draggable: true,
    onDragStart: () => setDraggedIndex(index),
    onDragOver: (e: React.DragEvent) => e.preventDefault(),
    onDrop: () => {
      if (draggedIndex !== null) onMove(draggedIndex, index);
      setDraggedIndex(null);
    },
  });
}

const MAX_LOAD_RETRIES = 2;

/**
 * Every gallery image goes through here so sizing and error handling stay in one place.
 * A plain <img> is used because photos live on Drive / Supabase, and those
 * hosts resize them for us (see photoUrl / photoSrcSet).
 *
 * Drive sometimes refuses a request when a page loads many photos at once,
 * so a failed image is retried a couple of times before showing a placeholder.
 */
export function PhotoImage({
  src,
  width,
  sizes,
  alt,
  className = "",
  lazy = true,
  onClick,
}: {
  src: string;
  /** Fallback width for browsers without srcset support. */
  width: number;
  /** How wide the image is shown, e.g. "(min-width: 640px) 33vw, 50vw". */
  sizes: string;
  alt: string;
  className?: string;
  lazy?: boolean;
  onClick?: (e: React.MouseEvent) => void;
}) {
  const [retries, setRetries] = useState(0);
  const [failed, setFailed] = useState(false);

  function handleError() {
    if (retries >= MAX_LOAD_RETRIES) {
      setFailed(true);
      return;
    }
    setTimeout(() => setRetries((n) => n + 1), 1000 * (retries + 1));
  }

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`${className} aspect-[4/3] flex items-center justify-center bg-[#e8e4da] dark:bg-[#222] text-xs italic text-[#777]`}
      >
        Photo unavailable
      </div>
    );
  }

  const retrySuffix = retries > 0 ? `?retry=${retries}` : "";

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={photoUrl(src, width) + retrySuffix}
      srcSet={photoSrcSet(src, retrySuffix)}
      sizes={sizes}
      alt={alt}
      loading={lazy ? "lazy" : "eager"}
      className={className}
      onClick={onClick}
      onError={handleError}
    />
  );
}
