import "server-only";
import { accountsEnabled, getDb, type DB, type Prisma } from "@/db";
import type { CartItem } from "./cart-math";
import { gradeIdFromLabel, parseVariant, stockKey, type Stock } from "./units";

/**
 * Stock is counted from units once a product has any: until the first unit of a product is added,
 * it is not tracked and sells as before, so connecting a database never empties the shop.
 */

type Tx = Prisma.TransactionClient;

/** Slugs taken off sale in the console. Empty when accounts are off. */
export async function hiddenSlugs(): Promise<string[]> {
  if (!accountsEnabled) return [];
  // The shop never goes down with the database: if it can't be read, every listing shows.
  return safeRead("hiddenSlugs", [], async () => {
    const rows = await (await getDb()).listing.findMany({ where: { published: false }, select: { slug: true } });
    return rows.map((r) => r.slug);
  });
}

/** Runs a read for a shop page; on a database error, logs it and returns the fallback instead of failing the page. */
export async function safeRead<T>(what: string, fallback: T, read: () => Promise<T>): Promise<T> {
  try {
    return await read();
  } catch (e) {
    if (process.env.NODE_ENV === "development") {
      // Next's dev overlay treats console.error as an uncaught page error, even though
      // the shop has recovered with fallback data (for example during a DNS outage).
      console.warn(`[db] ${what} unavailable; using fallback data.`, e instanceof Error ? e.message : e);
    } else {
      console.error(`[db] ${what} failed; showing the page without it.`, e);
    }
    return fallback;
  }
}

/** What a product page shows: units on sale by colour, storage and grade. null when the product isn't tracked. */
export async function stockFor(slug: string): Promise<Stock | null> {
  if (!accountsEnabled) return null;
  return safeRead("stockFor", null, () => readStock(slug));
}

async function readStock(slug: string): Promise<Stock | null> {
  const db = await getDb();
  const [n, rows] = await Promise.all([
    db.unit.count({ where: { slug } }),
    db.unit.findMany({ where: { slug, status: "listed" }, select: { color: true, storage: true, grade: true, battery: true, checkedAt: true } }),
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

const trackedSlugs = async (db: DB | Tx, slugs: string[]) =>
  new Set((await db.unit.findMany({ where: { slug: { in: slugs } }, distinct: ["slug"], select: { slug: true } })).map((r) => r.slug));

/**
 * Holds units on sale for each line of a new order, oldest stock first. Lines for products that aren't
 * tracked are skipped. Returns the lines that couldn't be filled; the caller rolls back if any.
 */
export async function reserveUnits(tx: Tx, orderId: string, items: CartItem[]): Promise<CartItem[]> {
  const tracked = await trackedSlugs(tx, [...new Set(items.map((i) => i.slug))]);
  const short: CartItem[] = [];
  for (const i of items) {
    if (!tracked.has(i.slug)) continue;
    const grade = gradeIdFromLabel(i.grade);
    const { color, storage } = parseVariant(i.variant);
    if (!grade) {
      short.push(i);
      continue;
    }
    // Locks the rows it takes and skips rows another order is taking right now, so two orders never get one unit.
    const free = await tx.$queryRaw<{ id: string }[]>`
      select id from "unit"
      where slug = ${i.slug} and grade = ${grade} and color = ${color} and storage = ${storage} and status = 'listed'
      order by added_at
      limit ${i.qty}
      for update skip locked`;
    if (free.length < i.qty) {
      short.push(i);
      continue;
    }
    await tx.unit.updateMany({ where: { id: { in: free.map((u) => u.id) } }, data: { status: "reserved", orderId } });
  }
  return short;
}

/** Moves an order's units on when the order does: cancelled puts them back on sale, returned sends them to the lab, delivered sells them. */
export async function unitsFollowOrder(db: DB | Tx, orderId: string, to: string) {
  if (to === "cancelled") await db.unit.updateMany({ where: { orderId }, data: { status: "listed", orderId: null } });
  if (to === "returned")
    await db.unit.updateMany({ where: { orderId }, data: { status: "in_lab", orderId: null, checks: {}, checkedAt: null, checkedByUserId: null } });
  if (to === "delivered") await db.unit.updateMany({ where: { orderId }, data: { status: "sold" } });
}

/** Units held for an order, and how many each line still needs (for lines of tracked products). */
export async function orderUnits(orderId: string, items: CartItem[]) {
  const db = await getDb();
  const [held, tracked] = await Promise.all([
    db.unit.findMany({ where: { orderId }, orderBy: { serial: "asc" } }),
    trackedSlugs(db, [...new Set(items.map((i) => i.slug))]),
  ]);
  return items.map((i) => {
    const grade = gradeIdFromLabel(i.grade) ?? "";
    const { color, storage } = parseVariant(i.variant);
    const units = held.filter((u) => u.slug === i.slug && u.grade === grade && u.color === color && u.storage === storage);
    return { item: i, grade, color, storage, tracked: tracked.has(i.slug), units, missing: tracked.has(i.slug) ? Math.max(0, i.qty - units.length) : 0 };
  });
}

/** Units on sale that could fill a line, for the console's "Hold this unit" list. */
export async function freeUnitsFor(slug: string, grade: string, color: string, storage: string) {
  const db = await getDb();
  return db.unit.findMany({
    where: { slug, grade, color, storage, status: "listed" },
    select: { id: true, serial: true, battery: true },
    orderBy: { addedAt: "asc" },
    take: 20,
  });
}

/** Per product: units by status, and whether it is on sale. */
export async function productStock() {
  const db = await getDb();
  const [rows, hidden] = await Promise.all([
    db.unit.groupBy({ by: ["slug", "status"], _count: { _all: true } }),
    db.listing.findMany({ where: { published: false }, select: { slug: true } }),
  ]);
  const by: Record<string, Record<string, number>> = {};
  for (const r of rows) (by[r.slug] ??= {})[r.status] = r._count._all;
  return { by, hidden: new Set(hidden.map((h) => h.slug)) };
}

/** Price overrides set by staff in the console. Empty when accounts are off or the DB is unavailable. */
export async function priceOverrides(): Promise<Record<string, { price: number; old: number }>> {
  if (!accountsEnabled) return {};
  return safeRead("priceOverrides", {}, async () => {
    const db = await getDb();
    const rows = await db.listing.findMany({
      where: { OR: [{ price: { not: null } }, { oldPrice: { not: null } }] },
      select: { slug: true, price: true, oldPrice: true },
    });
    const { getProduct } = await import("./data");
    const map: Record<string, { price: number; old: number }> = {};
    for (const r of rows) {
      const p = getProduct(r.slug);
      if (p) map[r.slug] = { price: r.price ?? p.price, old: r.oldPrice ?? p.old };
    }
    return map;
  });
}

/** Tracked products with `low` or fewer units on sale (for the overview). The owner sets `low` in Settings. */
export async function lowStockCount(low: number) {
  const { by } = await productStock();
  return Object.values(by).filter((s) => (s.listed ?? 0) <= low).length;
}
