"use server";

import { refresh } from "next/cache";
import { getDb } from "@/db";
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
    const o = await db.order.findUnique({ where: { id }, select: { items: true } });
    const missing = o ? (await orderUnits(id, o.items as unknown as CartItem[])).reduce((n, l) => n + l.missing, 0) : 0;
    if (missing) return { ok: false, error: `Hold a unit for every item before packing: ${missing} still needed.` };
  }
  const moved = await db.$transaction(async (tx) => {
    const done = await tx.order.updateMany({ where: { id, status: from }, data: { status: to } });
    if (!done.count) return false;
    await unitsFollowOrder(tx, id, to);
    await tx.statusEvent.create({ data: { id: makeId("EV", 10), kind: "order", refId: id, status: to, note: note?.slice(0, 300) || null, byUserId: staff.id } });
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
  const done = await db.repairBooking.updateMany({ where: { id, status: from }, data: { status: to } });
  if (!done.count) return { ok: false, error: "Someone else updated this repair. Refresh to see where it is now." };
  await db.statusEvent.create({ data: { id: makeId("EV", 10), kind: "repair", refId: id, status: to, note: note?.slice(0, 300) || null, byUserId: staff.id } });
  refresh();
  return { ok: true };
}
