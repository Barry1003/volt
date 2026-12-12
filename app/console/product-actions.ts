"use server";

import { refresh } from "next/cache";
import { getDb } from "@/db";
import { findProduct } from "@/lib/catalogue";
import { products as builtIn } from "@/lib/data";
import { deletePhoto } from "@/lib/photos";
import { checkDraft, slugify, type DraftErrors, type ProductDraft } from "@/lib/product-draft";
import { requireStaff } from "@/lib/staff";

export type SaveResult = { ok: true; slug: string } | { ok: false; errors: DraftErrors; error?: string };

const builtInSlugs = new Set(builtIn.map((p) => p.slug));

/**
 * Adds a product (slug undefined) or saves changes to one already in the shop, built in or added here.
 * A new product goes on sale straight away. Its photos are saved in the order given, cover first.
 */
export async function saveProduct(draft: ProductDraft, slug?: string): Promise<SaveResult> {
  const staff = await requireStaff();
  const { errors, row, photos } = checkDraft(draft);
  if (!row) return { ok: false, errors };
  const db = await getDb();

  if (slug) {
    if (!(await findProduct(slug))) return { ok: false, errors: {}, error: "That product isn't in the shop any more." };
    // Units in stock are tied to a colour and a storage size: those can't be taken off while units hold them.
    const held = await db.unit.findMany({ where: { slug, status: { not: "sold" } }, distinct: ["color", "storage"], select: { color: true, storage: true } });
    const goneColor = held.find((u) => !row.colors.some((c) => c.name === u.color));
    const goneStorage = held.find((u) => !row.storages.some((s) => s.id === u.storage));
    if (goneColor) return { ok: false, errors: { colors: `Units in ${goneColor.color} are still in stock, so that colour has to stay.` } };
    if (goneStorage) return { ok: false, errors: { storages: `Units with ${goneStorage.storage} are still in stock, so that size has to stay.` } };
  } else {
    slug = await freeSlug(row.name, row.brand);
  }

  const data = { ...row, byUserId: staff.id };
  const before = await db.listing.findUnique({ where: { slug }, select: { photos: true } });
  await db.$transaction([
    db.product.upsert({ where: { slug }, create: { slug, ...data }, update: data }),
    db.listing.upsert({
      where: { slug },
      create: { slug, photos, byUserId: staff.id },
      update: { photos, byUserId: staff.id, updatedAt: new Date() },
    }),
  ]);
  for (const k of before?.photos ?? []) if (!photos.includes(k)) await deletePhoto(k);
  refresh();
  return { ok: true, slug };
}

/**
 * Removes a product added in the console. One with units in the system can't go (their history needs it):
 * take it off sale instead. For a built-in product this drops the console's changes and photos, back to lib/data.ts.
 */
export async function removeProduct(slug: string): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireStaff();
  const db = await getDb();
  const custom = !builtInSlugs.has(slug);
  if (custom && (await db.unit.count({ where: { slug } })))
    return { ok: false, error: "This product has units in the system, so it can't be deleted. Take it off sale instead." };
  const listing = await db.listing.findUnique({ where: { slug }, select: { photos: true } });
  await db.$transaction([
    db.product.deleteMany({ where: { slug } }),
    custom ? db.listing.deleteMany({ where: { slug } }) : db.listing.updateMany({ where: { slug }, data: { photos: [] } }),
  ]);
  for (const k of listing?.photos ?? []) await deletePhoto(k);
  refresh();
  return { ok: true };
}

/** "galaxy-a55", or "samsung-galaxy-a55" if taken, then "-2", "-3"… */
async function freeSlug(name: string, brand: string) {
  const db = await getDb();
  const first = slugify(name);
  const tries = [first, slugify(`${brand} ${name}`)];
  for (let n = 2; n < 50; n++) tries.push(`${tries[1]}-${n}`);
  for (const s of tries) {
    if (builtInSlugs.has(s)) continue;
    if (!(await db.product.findUnique({ where: { slug: s }, select: { slug: true } })) && !(await db.listing.findUnique({ where: { slug: s }, select: { slug: true } }))) return s;
  }
  return `${first}-${Date.now().toString(36)}`;
}
