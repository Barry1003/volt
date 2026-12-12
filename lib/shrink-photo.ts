import { MAX_PHOTO_BYTES, PHOTO_MAX_SIDE } from "./photo-rules";

/**
 * Shrinks a photo in the browser before it goes up: longest side 1600px, WebP where the browser can write it.
 * Re-drawing also drops the camera's EXIF data (location included).
 */
export async function shrinkPhoto(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, PHOTO_MAX_SIDE / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * k);
  canvas.height = Math.round(bmp.height * k);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const encode = (type: string, q?: number) => new Promise<Blob | null>((ok) => canvas.toBlob(ok, type, q));
  const webp = await encode("image/webp", 0.86);
  // Browsers that can't write WebP hand back a PNG; if that is too big, fall back to JPEG.
  if (webp && (webp.type === "image/webp" || webp.size <= MAX_PHOTO_BYTES)) return webp;
  return (await encode("image/jpeg", 0.86)) ?? file;
}
