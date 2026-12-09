import "server-only";
import { and, asc, count, eq, inArray, sql } from "drizzle-orm";
import { accountsEnabled, getDb, type DB } from "@/db";
import { listing, unit } from "@/db/schema";
import type { CartItem } from "./cart-math";
import { gradeIdFromLabel, parseVariant, stockKey, type Stock } from "./units";

/**
 * Stock is counted from units once a product has any: until the first unit of a product is added,
 * it is not tracked and sells as before, so connecting a database never empties the shop.
 */

/** Slugs taken off sale in the console. Empty when accounts are off. */
export async function hiddenSlugs(): Promise<string[]> {
  if (!accountsEnabled) return [];
  const db = await getDb();
  const rows = await db.select({ slug: listing.slug }).from(listing).where(eq(listing.published, false));
  return rows.map((r) => r.slug);
}

/** What a product page shows: units on sale by colour, storage and grade. null when the product isn't tracked. */
export async function stockFor(slug: string): Promise<Stock | null> {
  if (!accountsEnabled) return null;
  const db = await getDb();
  const [[{ n }], rows] = await Promise.all([
    db.select({ n: count() }).from(unit).where(eq(unit.slug, slug)),
    db
      .select({ color: unit.color, storage: unit.storage, grade: unit.grade, battery: unit.battery, checkedAt: unit.checkedAt })
      .from(unit)
      .where(and(eq(unit.slug, slug), eq(unit.status, "listed"))),
  ]);
  if (!n) return null;
  const stock: Stock = { counts: {}, battery: {}, checkedAt: null };
  for (const r of rows) {
    const k = stockKey(r);
    stock.counts[k] = (stock.counts[k] ?? 0) + 1;
    if (r.battery != null) {
      const [lo, hi] = stock.battery[k] ?? [r.battery, r.battery];
      stock.battery[k] = [Math.min(lo, r.battery), Math.max(hi, r.battery)];
    }
    if (r.checkedAt && (!stock.checkedAt || r.checkedAt.toISOString() > stock.checkedAt)) stock.checkedAt = r.checkedAt.toISOString();
  }
  return stock;
}

type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];

/**
 * Holds units on sale for each line of a new order, oldest stock first. Lines for products that aren't
 * tracked are skipped. Returns the lines that couldn't be filled; the caller rolls back if any.
 */
export async function reserveUnits(tx: Tx, orderId: string, items: CartItem[]): Promise<CartItem[]> {
  const slugs = [...new Set(items.map((i) => i.slug))];
  const tracked = new Set(
    (await tx.selectDistinct({ slug: unit.slug }).from(unit).where(inArray(unit.slug, slugs))).map((r) => r.slug),
  );
  const short: CartItem[] = [];
  for (const i of items) {
    if (!tracked.has(i.slug)) continue;
    const grade = gradeIdFromLabel(i.grade);
    const { color, storage } = parseVariant(i.variant);
    if (!grade) {
      short.push(i);
      continue;
    }
    const free = await tx
      .select({ id: unit.id })
      .from(unit)
      .where(and(eq(unit.slug, i.slug), eq(unit.grade, grade), eq(unit.color, color), eq(unit.storage, storage), eq(unit.status, "listed")))
      .orderBy(asc(unit.addedAt))
      .limit(i.qty)
      .for("update", { skipLocked: true });
    if (free.length < i.qty) {
      short.push(i);
      continue;
    }
    await tx
      .update(unit)
      .set({ status: "reserved", orderId })
      .where(inArray(unit.id, free.map((u) => u.id)));
  }
  return short;
}

/** Moves an order's units on when the order does: cancelled puts them back on sale, returned sends them to the lab, delivered sells them. */
export async function unitsFollowOrder(db: DB | Tx, orderId: string, to: string) {
  if (to === "cancelled") await db.update(unit).set({ status: "listed", orderId: null }).where(eq(unit.orderId, orderId));
  if (to === "returned")
    await db.update(unit).set({ status: "in_lab", orderId: null, checks: {}, checkedAt: null, checkedByUserId: null }).where(eq(unit.orderId, orderId));
  if (to === "delivered") await db.update(unit).set({ status: "sold" }).where(eq(unit.orderId, orderId));
}

/** Units held for an order, and how many each line still needs (for lines of tracked products). */
export async function orderUnits(orderId: string, items: CartItem[]) {
  const db = await getDb();
  const [held, trackedRows] = await Promise.all([
    db.select().from(unit).where(eq(unit.orderId, orderId)).orderBy(asc(unit.serial)),
    db.selectDistinct({ slug: unit.slug }).from(unit).where(inArray(unit.slug, [...new Set(items.map((i) => i.slug))])),
  ]);
  const tracked = new Set(trackedRows.map((r) => r.slug));
  const lines = items.map((i) => {
    const grade = gradeIdFromLabel(i.grade) ?? "";
    const { color, storage } = parseVariant(i.variant);
    const units = held.filter((u) => u.slug === i.slug && u.grade === grade && u.color === color && u.storage === storage);
    return { item: i, grade, color, storage, tracked: tracked.has(i.slug), units, missing: tracked.has(i.slug) ? Math.max(0, i.qty - units.length) : 0 };
  });
  return lines;
}

/** Units on sale that could fill a line, for the console's "Assign a unit" list. */
export async function freeUnitsFor(slug: string, grade: string, color: string, storage: string) {
  const db = await getDb();
  return db
    .select({ id: unit.id, serial: unit.serial, battery: unit.battery })
    .from(unit)
    .where(and(eq(unit.slug, slug), eq(unit.grade, grade), eq(unit.color, color), eq(unit.storage, storage), eq(unit.status, "listed")))
    .orderBy(asc(unit.addedAt))
    .limit(20);
}

/** Per product: units by status, and whether it is on sale. */
export async function productStock() {
  const db = await getDb();
  const [rows, hidden] = await Promise.all([
    db.select({ slug: unit.slug, status: unit.status, n: count() }).from(unit).groupBy(unit.slug, unit.status),
    db.select({ slug: listing.slug }).from(listing).where(eq(listing.published, false)),
  ]);
  const by: Record<string, Record<string, number>> = {};
  for (const r of rows) (by[r.slug] ??= {})[r.status] = r.n;
  return { by, hidden: new Set(hidden.map((h) => h.slug)) };
}

export const LOW_STOCK = 2;

/** Tracked products with this many or fewer units on sale (for the overview). */
export async function lowStockCount() {
  const db = await getDb();
  const rows = await db
    .select({ slug: unit.slug, listed: sql<number>`count(*) filter (where ${unit.status} = 'listed')::int` })
    .from(unit)
    .groupBy(unit.slug);
  return rows.filter((r) => r.listed <= LOW_STOCK).length;
}
