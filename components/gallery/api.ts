// Browser-side calls to the admin photo endpoints.

const MAX_UPLOAD_EDGE_PX = 2000;
const JPEG_QUALITY = 0.85;
const SMALL_ENOUGH_BYTES = 1_500_000;

/** Shrink phone photos before upload so they stay well under the server's 4 MB limit. */
async function shrinkImage(file: File): Promise<Blob> {
  if (file.type === "image/gif") return file; // resizing would drop the animation

  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_UPLOAD_EDGE_PX / Math.max(bitmap.width, bitmap.height));

  if (scale === 1 && file.size < SMALL_ENOUGH_BYTES) {
    bitmap.close();
    return file;
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not encode image"))),
      "image/jpeg",
      JPEG_QUALITY
    )
  );
}

async function readJson<T>(res: Response): Promise<T> {
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}

/** Uploads one image and returns its public URL. */
export async function uploadPhoto(file: File, albumId: string): Promise<string> {
  const image = await shrinkImage(file);
  const fileName = image === file ? file.name : file.name.replace(/\.\w+$/, ".jpg");

  const form = new FormData();
  form.append("file", image, fileName);
  form.append("albumId", albumId);

  const res = await fetch("/api/admin/photos", { method: "POST", body: form });
  const { src } = await readJson<{ src: string }>(res);
  return src;
}

export interface DriveFolderListing {
  folderTitle: string;
  photos: { src: string; name: string }[];
  subfolders: { id: string; name: string }[];
}

export async function listDriveFolder(folderUrl: string): Promise<DriveFolderListing> {
  const res = await fetch("/api/admin/photos/drive", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: folderUrl }),
  });
  return readJson<DriveFolderListing>(res);
}
