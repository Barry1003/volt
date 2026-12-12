import { makeId } from "@/lib/ids";
import { MAX_PHOTO_BYTES, photoKey, photoUrl, sniffPhotoType } from "@/lib/photo-rules";
import { photoStore, putPhoto, STORAGE_VARS } from "@/lib/photos";
import { requireStaff } from "@/lib/staff";

const fail = (error: string, status = 400) => Response.json({ ok: false, error }, { status });
const SLUG = /^[a-z0-9-]{1,80}$/;

/**
 * Staff upload one product photo (form fields: photo, and slug when the product already exists).
 * It is only stored here: the photo joins a product when its photo list is saved (app/console/product-actions.ts),
 * so a half-finished new product never shows in the shop.
 */
export async function POST(req: Request) {
  try {
    await requireStaff();
  } catch {
    return fail("Only volt staff can upload photos.", 403);
  }
  if (photoStore === "off") return fail(`Photo storage isn't set up. Add ${STORAGE_VARS.join(", ")} in Vercel.`, 503);
  const form = await req.formData().catch(() => null);
  const slug = String(form?.get("slug") || "new");
  const file = form?.get("photo");
  if (!SLUG.test(slug)) return fail("That product isn't in the catalogue.");
  if (!(file instanceof File) || !file.size) return fail("Pick a photo to upload.");
  if (file.size > MAX_PHOTO_BYTES) return fail("That photo is too big. Use one under 4 MB.");
  const body = new Uint8Array(await file.arrayBuffer());
  const type = sniffPhotoType(body);
  if (!type) return fail("Use a JPG, PNG, WebP or AVIF photo.");

  const key = photoKey(slug, type, makeId("P", 12).slice(2).toLowerCase());
  try {
    await putPhoto(key, body, type);
  } catch (e) {
    console.error("[photos] upload failed", e);
    return fail("The photo couldn't be saved to storage. Check the NEON_STORAGE_* keys and the bucket name.", 502);
  }
  return Response.json({ ok: true, key, url: photoUrl(key) });
}
