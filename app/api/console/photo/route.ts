import { getDb } from "@/db";
import { getProduct } from "@/lib/data";
import { makeId } from "@/lib/ids";
import { MAX_PHOTO_BYTES, photoKey, photoUrl, sniffPhotoType } from "@/lib/photo-rules";
import { deletePhoto, photoStore, putPhoto, STORAGE_VARS } from "@/lib/photos";
import { requireStaff } from "@/lib/staff";

const fail = (error: string, status = 400) => Response.json({ ok: false, error }, { status });

/** Staff upload a product photo (form fields: slug, photo). It replaces the shop photo straight away. */
export async function POST(req: Request) {
  let staff;
  try {
    staff = await requireStaff();
  } catch {
    return fail("Only volt staff can change photos.", 403);
  }
  if (photoStore === "off") return fail(`Photo storage isn't set up. Add ${STORAGE_VARS.join(", ")} in Vercel.`, 503);
  const form = await req.formData().catch(() => null);
  const slug = String(form?.get("slug") ?? "");
  const file = form?.get("photo");
  if (!getProduct(slug)) return fail("That product isn't in the catalogue.");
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
  const db = await getDb();
  const before = await db.listing.findUnique({ where: { slug }, select: { photo: true } });
  const set = { photo: key, byUserId: staff.id, updatedAt: new Date() };
  await db.listing.upsert({ where: { slug }, create: { slug, ...set }, update: set });
  if (before?.photo) await deletePhoto(before.photo);
  return Response.json({ ok: true, url: photoUrl(key) });
}

/** Goes back to the built-in photo for a product. */
export async function DELETE(req: Request) {
  let staff;
  try {
    staff = await requireStaff();
  } catch {
    return fail("Only volt staff can change photos.", 403);
  }
  const slug = new URL(req.url).searchParams.get("slug") ?? "";
  if (!getProduct(slug)) return fail("That product isn't in the catalogue.");
  const db = await getDb();
  const before = await db.listing.findUnique({ where: { slug }, select: { photo: true } });
  if (before?.photo) {
    await db.listing.update({ where: { slug }, data: { photo: null, byUserId: staff.id, updatedAt: new Date() } });
    await deletePhoto(before.photo);
  }
  return Response.json({ ok: true });
}
