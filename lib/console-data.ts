import "server-only";
import { getDb } from "@/db";
import type { Order, RepairBooking, Unit } from "@/db/generated/client";
import type { CartItem } from "./cart-math";
import { lagosDayKey, lagosStartOfDay } from "./lagos";
import { ORDER_STATUSES, REPAIR_STATUSES } from "./status";
import { UNIT_STATUSES } from "./units";

export type ConsoleOrder = Omit<Order, "items"> & { items: CartItem[] };
export type ConsoleRepair = RepairBooking;
export type StatusEventRow = { status: string; note: string | null; at: Date; by: string | null };
const asOrder = (o: Order) => o as unknown as ConsoleOrder;

/** Counts per status, with every status present (0 when none). */
const byStatus = <S extends string>(statuses: readonly S[], rows: { status: string; _count: { _all: number } }[]) =>
  Object.fromEntries(statuses.map((s) => [s, rows.find((r) => r.status === s)?._count._all ?? 0])) as Record<S, number>;

export async function overview() {
  const db = await getDb();
  const since = lagosStartOfDay();
  const [sales, toPack, newOrders, repairsToday, needOrders] = await Promise.all([
    db.order.aggregate({ where: { placedAt: { gte: since }, status: { notIn: ["cancelled", "returned"] } }, _sum: { total: true }, _count: { _all: true } }),
    db.order.count({ where: { status: { in: ["lab_check", "packed"] } } }),
    db.order.count({ where: { status: "placed" } }),
    db.repairBooking.findMany({ where: { day: lagosDayKey(), status: { notIn: ["collected", "cancelled"] } }, orderBy: { slot: "asc" } }),
    db.order.findMany({ where: { status: "placed" }, orderBy: { placedAt: "asc" }, take: 8 }),
  ]);
  return {
    salesToday: sales._sum.total ?? 0,
    ordersToday: sales._count._all,
    newOrders,
    toPack,
    repairsToday,
    needOrders: needOrders.map(asOrder),
  };
}

export async function orderCounts() {
  const db = await getDb();
  const rows = await db.order.groupBy({ by: ["status"], _count: { _all: true } });
  return byStatus(ORDER_STATUSES, rows);
}

export async function listOrders(status: string) {
  const db = await getDb();
  const rows = await db.order.findMany({ where: { status }, orderBy: { placedAt: status === "delivered" ? "desc" : "asc" }, take: 100 });
  return rows.map(asOrder);
}

export async function getOrderWithEvents(id: string) {
  const db = await getDb();
  const o = await db.order.findUnique({ where: { id } });
  if (!o) return null;
  return { order: asOrder(o), events: await events("order", id) };
}

export async function repairCounts() {
  const db = await getDb();
  const rows = await db.repairBooking.groupBy({ by: ["status"], _count: { _all: true } });
  return byStatus(REPAIR_STATUSES, rows);
}

export async function listRepairs() {
  const db = await getDb();
  return db.repairBooking.findMany({ where: { status: { not: "cancelled" } }, orderBy: [{ day: "asc" }, { slot: "asc" }], take: 200 });
}

export async function getRepairWithEvents(id: string) {
  const db = await getDb();
  const r = await db.repairBooking.findUnique({ where: { id } });
  if (!r) return null;
  return { repair: r, events: await events("repair", id) };
}

async function events(kind: "order" | "repair", refId: string): Promise<StatusEventRow[]> {
  const db = await getDb();
  const rows = await db.statusEvent.findMany({ where: { kind, refId }, orderBy: { at: "asc" }, include: { by: { select: { name: true } } } });
  return rows.map((e) => ({ status: e.status, note: e.note, at: e.at, by: e.by?.name ?? null }));
}

/** Revenue per day for the last N days (Lagos time), newest first. */
export async function revenueByDay(days = 7) {
  const db = await getDb();
  const since = new Date(lagosStartOfDay().getTime() - (days - 1) * 86_400_000);
  const orders = await db.order.findMany({
    where: { placedAt: { gte: since }, status: { notIn: ["cancelled", "returned"] } },
    select: { total: true, placedAt: true },
  });
  const map = new Map<string, number>();
  for (let i = 0; i < days; i++) {
    const d = new Date(lagosStartOfDay().getTime() - i * 86_400_000);
    map.set(lagosDayKey(d), 0);
  }
  for (const o of orders) map.set(lagosDayKey(o.placedAt), (map.get(lagosDayKey(o.placedAt)) ?? 0) + o.total);
  return [...map.entries()].reverse().map(([day, total]) => ({ day, total }));
}

/** List of customers with their order count and total spent. */
export async function listCustomers() {
  const db = await getDb();
  const users = await db.user.findMany({
    where: { role: "customer" },
    select: { id: true, name: true, email: true, phoneNumber: true, createdAt: true, _count: { select: { orders: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const totals = await db.order.groupBy({
    by: ["userId"],
    where: { userId: { in: users.map((u) => u.id) }, status: { notIn: ["cancelled", "returned"] } },
    _sum: { total: true },
  });
  const spentMap = new Map(totals.map((t) => [t.userId, t._sum.total ?? 0]));
  return users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phoneNumber,
    createdAt: u.createdAt,
    orders: u._count.orders,
    spent: spentMap.get(u.id) ?? 0,
  }));
}

export type ConsoleUnit = Omit<Unit, "checks"> & { checks: Record<string, boolean> };

export async function unitCounts(slug?: string) {
  const db = await getDb();
  const rows = await db.unit.groupBy({ by: ["status"], where: slug ? { slug } : undefined, _count: { _all: true } });
  return byStatus(UNIT_STATUSES, rows);
}

/** Units in one status, oldest first in the lab (they've waited longest), newest first otherwise. */
export async function listUnits(status: string, slug?: string) {
  const db = await getDb();
  const rows = await db.unit.findMany({ where: { status, ...(slug ? { slug } : {}) }, orderBy: { addedAt: status === "in_lab" ? "asc" : "desc" }, take: 200 });
  return rows as ConsoleUnit[];
}

export async function getUnit(id: string) {
  const db = await getDb();
  const u = await db.unit.findUnique({ where: { id }, include: { checkedBy: { select: { name: true } }, order: { select: { status: true } } } });
  if (!u) return null;
  const { checkedBy, order, ...rest } = u;
  return { ...(rest as ConsoleUnit), checkedBy: checkedBy?.name ?? null, orderStatus: order?.status ?? null };
}
