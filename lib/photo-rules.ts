/** Shared by the console upload, the upload route and the photo route. No server-only imports. */

export const PHOTO_TYPES: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png", "image/avif": "avif" };
/** After the browser shrinks it (longest side 1600px), a photo is well under this. */
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
export const PHOTO_MAX_SIDE = 1600;

const KEY = /^products\/[a-z0-9-]{1,80}\/[a-z0-9]{8,40}\.(webp|jpg|png|avif)$/;

/** A fresh key per upload, so a cached photo never goes stale. */
export function photoKey(slug: string, type: string, id: string) {
  return `products/${slug}/${id}.${PHOTO_TYPES[type]}`;
}
export const isPhotoKey = (key: string) => KEY.test(key);
export const photoUrl = (key: string) => `/api/photos/${key}`;

/** Checks the first bytes, so a file named .jpg that isn't an image is turned away. */
export function sniffPhotoType(b: Uint8Array): string | null {
  const at = (i: number, ...xs: number[]) => xs.every((x, k) => b[i + k] === x);
  if (at(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (at(0, 0x89, 0x50, 0x4e, 0x47)) return "image/png";
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp";
  if (at(4, 0x66, 0x74, 0x79, 0x70) && (at(8, 0x61, 0x76, 0x69, 0x66) || at(8, 0x61, 0x76, 0x69, 0x73))) return "image/avif";
  return null;
}
