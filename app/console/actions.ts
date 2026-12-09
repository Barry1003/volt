"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { getDb } from "@/db";
import { order, repairBooking, statusEvent } from "@/db/schema";
import type { CartItem } from "@/lib/cart-math";
import { makeId } from "@/lib/ids";
import { orderUnits, unitsFollowOrder } from "@/lib/stock";
import { requireStaff } from "@/lib/staff";
import { ORDER_STATUSES, REPAIR_STATUSES } from "@/lib/status";

export type ActionResult = { ok: true } | { ok: false; error: string };

/**
 * Moves an order to a new status. `from` is the status the staff member saw: if someone else moved it
 * in the meantime, nothing changes and they are told, so two people can't skip a step by clicking at once.
 */
export async function setOrderStatus(id: string, from: string, to: string, note?: string): Promise<ActionResult> {
  const staff = await requireStaff();
  if (!(ORDER_STATUSES as readonly string[]).includes(to)) return { ok: false, error: "That isn't an order status." };
  const db = await getDb();
  if (to === "packed") {
    const [o] = await db.select({ items: order.items }).from(order).where(eq(order.id, id)).limit(1);
    const missing = o ? (await orderUnits(id, o.items as CartItem[])).reduce((n, l) => n + l.missing, 0) : 0;
    if (missing) return { ok: false, error: `Hold a unit for every item before packing: ${missing} still needed.` };
  }
  const moved = await db.transaction(async (tx) => {
    const done = await tx.update(order).set({ status: to }).where(and(eq(order.id, id), eq(order.status, from))).returning({ id: order.id });
    if (!done.length) return false;
    await unitsFollowOrder(tx, id, to);
    await tx.insert(statusEvent).values({ id: makeId("EV", 10), kind: "order", refId: id, status: to, note: note?.slice(0, 300) || null, byUserId: staff.id });
    return true;
  });
  if (!moved) return { ok: false, error: "Someone else updated this order. Refresh to see where it is now." };
  refresh();
  return { ok: true };
}

export async function setRepairStatus(id: string, from: string, to: string, note?: string): Promise<ActionResult> {
  const staff = await requireStaff();
  if (!(REPAIR_STATUSES as readonly string[]).includes(to)) return { ok: false, error: "That isn't a repair status." };
  const db = await getDb();
  const done = await db
    .update(repairBooking)
    .set({ status: to })
    .where(and(eq(repairBooking.id, id), eq(repairBooking.status, from)))
    .returning({ id: repairBooking.id });
  if (!done.length) return { ok: false, error: "Someone else updated this repair. Refresh to see where it is now." };
  await db.insert(statusEvent).values({ id: makeId("EV", 10), kind: "repair", refId: id, status: to, note: note?.slice(0, 300) || null, byUserId: staff.id });
  refresh();
  return { ok: true };
}
