import "server-only";
import { and, asc, count, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { order, repairBooking, statusEvent, unit, user } from "@/db/schema";
import type { CartItem } from "./cart-math";
import { lagosDayKey, lagosStartOfDay } from "./lagos";
import { ORDER_STATUSES, REPAIR_STATUSES } from "./status";
import { UNIT_STATUSES } from "./units";

export type ConsoleOrder = typeof order.$inferSelect & { items: CartItem[] };
export type ConsoleRepair = typeof repairBooking.$inferSelect;
export type StatusEventRow = { status: string; note: string | null; at: Date; by: string | null };

export async function overview() {
  const db = await getDb();
  const since = lagosStartOfDay();
  const [[sales], [toPack], [newOrders], repairsToday, needOrders] = await Promise.all([
    db
      .select({ total: sql<number>`coalesce(sum(${order.total}), 0)::int`, n: count() })
      .from(order)
      .where(and(gte(order.placedAt, since), sql`${order.status} not in ('cancelled','returned')`)),
    db.select({ n: count() }).from(order).where(inArray(order.status, ["lab_check", "packed"])),
    db.select({ n: count() }).from(order).where(eq(order.status, "placed")),
    db.select().from(repairBooking).where(and(eq(repairBooking.day, lagosDayKey()), sql`${repairBooking.status} not in ('collected','cancelled')`)).orderBy(asc(repairBooking.slot)),
    db.select().from(order).where(eq(order.status, "placed")).orderBy(asc(order.placedAt)).limit(8),
  ]);
  return {
    salesToday: sales.total,
    ordersToday: sales.n,
    newOrders: newOrders.n,
    toPack: toPack.n,
    repairsToday: repairsToday as ConsoleRepair[],
    needOrders: needOrders as ConsoleOrder[],
  };
}

export async function orderCounts() {
  const db = await getDb();
  const rows = await db.select({ status: order.status, n: count() }).from(order).groupBy(order.status);
  return Object.fromEntries(ORDER_STATUSES.map((s) => [s, rows.find((r) => r.status === s)?.n ?? 0])) as Record<(typeof ORDER_STATUSES)[number], number>;
}

export async function listOrders(status: string) {
  const db = await getDb();
  const rows = await db.select().from(order).where(eq(order.status, status)).orderBy(status === "delivered" ? desc(order.placedAt) : asc(order.placedAt)).limit(100);
  return rows as ConsoleOrder[];
}

export async function getOrderWithEvents(id: string) {
  const db = await getDb();
  const [o] = await db.select().from(order).where(eq(order.id, id)).limit(1);
  if (!o) return null;
  return { order: o as ConsoleOrder, events: await events("order", id) };
}

export async function repairCounts() {
  const db = await getDb();
  const rows = await db.select({ status: repairBooking.status, n: count() }).from(repairBooking).groupBy(repairBooking.status);
  return Object.fromEntries(REPAIR_STATUSES.map((s) => [s, rows.find((r) => r.status === s)?.n ?? 0])) as Record<(typeof REPAIR_STATUSES)[number], number>;
}

export async function listRepairs() {
  const db = await getDb();
  return db.select().from(repairBooking).where(sql`${repairBooking.status} <> 'cancelled'`).orderBy(asc(repairBooking.day), asc(repairBooking.slot)).limit(200);
}

export async function getRepairWithEvents(id: string) {
  const db = await getDb();
  const [r] = await db.select().from(repairBooking).where(eq(repairBooking.id, id)).limit(1);
  if (!r) return null;
  return { repair: r, events: await events("repair", id) };
}

async function events(kind: "order" | "repair", refId: string): Promise<StatusEventRow[]> {
  const db = await getDb();
  return db
    .select({ status: statusEvent.status, note: statusEvent.note, at: statusEvent.at, by: user.name })
    .from(statusEvent)
    .leftJoin(user, eq(user.id, statusEvent.byUserId))
    .where(and(eq(statusEvent.kind, kind), eq(statusEvent.refId, refId)))
    .orderBy(asc(statusEvent.at));
}

export type ConsoleUnit = typeof unit.$inferSelect;

export async function unitCounts(slug?: string) {
  const db = await getDb();
  const rows = await db
    .select({ status: unit.status, n: count() })
    .from(unit)
    .where(slug ? eq(unit.slug, slug) : undefined)
    .groupBy(unit.status);
  return Object.fromEntries(UNIT_STATUSES.map((s) => [s, rows.find((r) => r.status === s)?.n ?? 0])) as Record<(typeof UNIT_STATUSES)[number], number>;
}

/** Units in one status, oldest first in the lab (they've waited longest), newest first otherwise. */
export async function listUnits(status: string, slug?: string) {
  const db = await getDb();
  return db
    .select()
    .from(unit)
    .where(and(eq(unit.status, status), slug ? eq(unit.slug, slug) : undefined))
    .orderBy(status === "in_lab" ? asc(unit.addedAt) : desc(unit.addedAt))
    .limit(200);
}

export async function getUnit(id: string) {
  const db = await getDb();
  const [row] = await db
    .select({ unit, checkedBy: user.name, orderStatus: order.status })
    .from(unit)
    .leftJoin(user, eq(user.id, unit.checkedByUserId))
    .leftJoin(order, eq(order.id, unit.orderId))
    .where(eq(unit.id, id))
    .limit(1);
  return row ? { ...row.unit, checkedBy: row.checkedBy, orderStatus: row.orderStatus } : null;
}
