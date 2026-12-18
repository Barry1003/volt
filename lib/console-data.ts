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

const LAGOS_OFFSET = 60 * 60 * 1000;
/** The instant a Lagos calendar month began, `back` months before this one. */
function lagosMonthStart(back = 0, now = new Date()) {
  const l = new Date(now.getTime() + LAGOS_OFFSET);
  return new Date(Date.UTC(l.getUTCFullYear(), l.getUTCMonth() - back, 1) - LAGOS_OFFSET);
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * Everything the overview shows beyond today's numbers: this month against last (takings, fulfilled orders,
 * new customers, refunds), six months of takings against the same months a year before, where this month's
 * orders are, takings by kind of device, the latest orders and the latest things staff did.
 */
export async function dashboard() {
  const db = await getDb();
  const m0 = lagosMonthStart(0);
  const m1 = lagosMonthStart(1);
  const from = lagosMonthStart(17); // 6 months now + the same 6 a year before
  const live = { notIn: ["cancelled", "returned"] };

  const [orders, delivered, returned, usersNow, usersBefore, recent, events] = await Promise.all([
    db.order.findMany({ where: { placedAt: { gte: from }, status: live }, select: { total: true, placedAt: true, status: true, items: true } }),
    db.statusEvent.findMany({ where: { kind: "order", status: "delivered", at: { gte: m1 } }, select: { at: true } }),
    db.statusEvent.findMany({ where: { kind: "order", status: "returned", at: { gte: m1 } }, select: { at: true, refId: true } }),
    db.user.count({ where: { role: "customer", createdAt: { gte: m0 } } }),
    db.user.count({ where: { role: "customer", createdAt: { gte: m1, lt: m0 } } }),
    db.order.findMany({ orderBy: { placedAt: "desc" }, take: 6 }),
    db.statusEvent.findMany({ orderBy: { at: "desc" }, take: 8, include: { by: { select: { name: true } } } }),
  ]);
  const refundRows = returned.length ? await db.order.findMany({ where: { id: { in: returned.map((r) => r.refId) } }, select: { id: true, total: true } }) : [];
  const refundOf = (since: Date, until?: Date) =>
    returned.filter((r) => r.at >= since && (!until || r.at < until)).reduce((n, r) => n + (refundRows.find((o) => o.id === r.refId)?.total ?? 0), 0);

  const inMonth = (d: Date, back: number) => d >= lagosMonthStart(back) && (back === 0 || d < lagosMonthStart(back - 1));
  const takings = (back: number) => orders.filter((o) => inMonth(o.placedAt, back)).reduce((n, o) => n + o.total, 0);

  const months = [5, 4, 3, 2, 1, 0].map((back) => {
    const start = lagosMonthStart(back);
    return { label: MONTHS[new Date(start.getTime() + LAGOS_OFFSET).getUTCMonth()], now: takings(back), before: takings(back + 12) };
  });

  const thisMonth = orders.filter((o) => o.placedAt >= m0);
  const status = {
    processing: thisMonth.filter((o) => ["placed", "lab_check", "packed"].includes(o.status)).length,
    shipped: thisMonth.filter((o) => o.status === "out_for_delivery").length,
    delivered: thisMonth.filter((o) => o.status === "delivered").length,
  };

  const byKind: Record<string, number> = { phone: 0, laptop: 0, other: 0 };
  const last90 = new Date(Date.now() - 90 * 86_400_000);
  for (const o of orders.filter((o) => o.placedAt >= last90))
    for (const i of o.items as unknown as CartItem[]) byKind[i.kind === "phone" || i.kind === "laptop" ? i.kind : "other"] += i.price * i.qty;

  return {
    kpis: {
      revenue: { now: takings(0), before: takings(1) },
      fulfilled: { now: delivered.filter((e) => e.at >= m0).length, before: delivered.filter((e) => e.at < m0).length },
      customers: { now: usersNow, before: usersBefore },
      refunds: { now: refundOf(m0), before: refundOf(m1, m0) },
    },
    months,
    status,
    byKind,
    recent: recent.map(asOrder),
    events: events.map((e) => ({ kind: e.kind, refId: e.refId, status: e.status, at: e.at, by: e.by?.name ?? null })),
  };
}

/** Every order, newest first, for the CSV export. */
export async function allOrders() {
  const db = await getDb();
  const rows = await db.order.findMany({ orderBy: { placedAt: "desc" }, take: 5000 });
  return rows.map(asOrder);
}

/** How many orders this customer has placed: by account, or by phone number for guests. */
export async function customerOrderCount(o: ConsoleOrder) {
  const db = await getDb();
  return db.order.count({ where: o.userId ? { userId: o.userId } : { phone: o.phone } });
}

/** A product's units (newest first) with who checked them, for its detail page. */
export async function productUnits(slug: string) {
  const db = await getDb();
  const rows = await db.unit.findMany({
    where: { slug },
    orderBy: { addedAt: "desc" },
    take: 500,
    select: { id: true, serial: true, color: true, storage: true, grade: true, battery: true, status: true, orderId: true, addedAt: true, checkedAt: true, checkedBy: { select: { name: true } } },
  });
  return rows.map(({ checkedBy, ...u }) => ({ ...u, checkedBy: checkedBy?.name ?? null }));
}

/* ---------- Complaints ---------- */

/** Complaints in one status (or all), most recent activity first, with the last message for the list. */
export async function listComplaints(status: string | null) {
  const db = await getDb();
  const rows = await db.complaint.findMany({
    where: status ? { status } : {},
    orderBy: { lastAt: "desc" },
    take: 100,
    include: { messages: { orderBy: { at: "desc" }, take: 1, select: { body: true, author: true } } },
  });
  return rows.map(({ messages, ...c }) => ({ ...c, last: messages[0] ?? null }));
}

export async function complaintCounts() {
  const db = await getDb();
  const [rows, unread] = await Promise.all([db.complaint.groupBy({ by: ["status"], _count: { _all: true } }), db.complaint.count({ where: { unread: true } })]);
  const by = Object.fromEntries(rows.map((r) => [r.status, r._count._all])) as Record<string, number>;
  return { open: by.open ?? 0, waiting: by.waiting ?? 0, resolved: by.resolved ?? 0, unread };
}

export async function getComplaint(id: string) {
  const db = await getDb();
  return db.complaint.findUnique({ where: { id }, include: { messages: { orderBy: { at: "asc" } } } });
}

/** The WhatsApp messages sent about an order, newest first, for its drawer. */
export async function whatsappFor(refId: string) {
  const db = await getDb();
  return db.whatsappLog.findMany({ where: { refId }, orderBy: { at: "desc" }, take: 10 });
}
