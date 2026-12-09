"use client";

import { useRef, useState } from "react";
import type { GalleryPhoto } from "@/types";
import { normalizePhotoSrc } from "@/lib/photos";
import { listDriveFolder, uploadPhoto } from "./api";
import { editButtonClass, editInputClass, newId } from "./shared";

const PUBLISH_HINT = " Click 'Save & Publish' to make them live.";
const ACCEPTED_TYPES = "image/jpeg,image/png,image/webp,image/gif,image/avif";

/** Admin-only panel with three ways to add photos: upload, Drive folder import, or a single link. */
export default function AddPhotosPanel({
  albumId,
  existingPhotos,
  onAddPhotos,
}: {
  albumId: string;
  existingPhotos: GalleryPhoto[];
  onAddPhotos: (photos: GalleryPhoto[]) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [driveFolderUrl, setDriveFolderUrl] = useState("");
  const [imageLink, setImageLink] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  const toPhotos = (srcs: string[]): GalleryPhoto[] =>
    srcs.map((src) => ({ id: newId("photo"), src }));

  async function uploadFiles(fileList: FileList | null) {
    const files = Array.from(fileList ?? []);
    if (files.length === 0) return;

    setBusy(true);
    const uploaded: string[] = [];
    const failed: string[] = [];

    // One request per file keeps each request small.
    for (const [i, file] of files.entries()) {
      setStatus(`Uploading ${i + 1} of ${files.length}: ${file.name}…`);
      try {
        uploaded.push(await uploadPhoto(file, albumId));
      } catch (err) {
        failed.push(`${file.name}: ${err instanceof Error ? err.message : "failed"}`);
      }
    }

    if (uploaded.length > 0) onAddPhotos(toPhotos(uploaded));
    setStatus(
      `Uploaded ${uploaded.length} of ${files.length}.` +
        (failed.length > 0 ? ` Failed — ${failed.join("; ")}` : "") +
        (uploaded.length > 0 ? PUBLISH_HINT : "")
    );
    setBusy(false);
    if (fileInput.current) fileInput.current.value = "";
  }

  async function importDriveFolder() {
    setBusy(true);
    setStatus("Reading Drive folder…");
    try {
      const folder = await listDriveFolder(driveFolderUrl);
      const alreadyInAlbum = new Set(existingPhotos.map((p) => p.src));
      const newSrcs = folder.photos.map((p) => p.src).filter((src) => !alreadyInAlbum.has(src));

      onAddPhotos(toPhotos(newSrcs));
      setDriveFolderUrl("");

      let message = `Imported ${newSrcs.length} photos from "${folder.folderTitle || "Drive"}".`;
      if (folder.subfolders.length > 0) {
        const names = folder.subfolders.map((s) => s.name).join(", ");
        message += ` Subfolders are skipped (${names}): import each into its own album.`;
      }
      if (newSrcs.length > 0) message += PUBLISH_HINT;
      setStatus(message);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Drive import failed.");
    } finally {
      setBusy(false);
    }
  }

  function addImageLink() {
    const src = normalizePhotoSrc(imageLink);
    if (!src) {
      setStatus("That isn't an image URL or Google Drive file link.");
      return;
    }
    onAddPhotos(toPhotos([src]));
    setImageLink("");
    setStatus("Photo added." + PUBLISH_HINT);
  }

  return (
    <div className="mb-4 p-3 border border-dashed border-[#b58900] dark:border-[#856700] bg-[#fffef2] dark:bg-[#1e1e14] text-xs font-sans space-y-2">
      <div className="font-bold uppercase tracking-wider">Add photos</div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileInput}
          type="file"
          accept={ACCEPTED_TYPES}
          multiple
          disabled={busy}
          onChange={(e) => uploadFiles(e.target.files)}
          className="text-xs"
        />
        <span className="text-[#777]">Large photos are resized before upload.</span>
      </div>

      <InputWithButton
        value={driveFolderUrl}
        onChange={setDriveFolderUrl}
        placeholder="Google Drive folder link (shared: anyone with the link)"
        buttonLabel="Import Folder"
        onSubmit={importDriveFolder}
        disabled={busy}
      />

      <InputWithButton
        value={imageLink}
        onChange={setImageLink}
        placeholder="Image URL or Drive file link"
        buttonLabel="Add Link"
        onSubmit={addImageLink}
        disabled={busy}
      />

      {status && <div className="italic">{status}</div>}
      <div className="text-[#777]">Drag photos to reorder. The first photo is the album cover.</div>
    </div>
  );
}

function InputWithButton({
  value,
  onChange,
  placeholder,
  buttonLabel,
  onSubmit,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  buttonLabel: string;
  onSubmit: () => void;
  disabled: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${editInputClass} flex-1 min-w-[220px]`}
      />
      <button onClick={onSubmit} disabled={disabled || !value.trim()} className={editButtonClass}>
        {buttonLabel}
      </button>
    </div>
  );
}
