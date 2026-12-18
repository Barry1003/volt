"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import { getDb } from "@/db";
import type { CartItem } from "@/lib/cart-math";
import { signDeliveryToken, makeDeliveryCode } from "@/lib/delivery-token";
import { makeId } from "@/lib/ids";
import { baseUrl, notifyOrder } from "@/lib/notify";
import { sendSms, smsEnabled } from "@/lib/sms";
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
  // Deliveries go through dispatchOrder (rider and code); here only pickups get "ready", and both get "delivered".
  if (to === "delivered" || to === "out_for_delivery") {
    const o = await db.order.findUnique({ where: { id }, select: { speed: true } });
    if (to === "delivered") after(() => notifyOrder(id, { kind: "delivered" }));
    else if (o?.speed === "pickup") after(() => notifyOrder(id, { kind: "ready" }));
  }
  refresh();
  return { ok: true };
}

/**
 * Dispatch an order: assign a rider, create a Delivery record, move status to out_for_delivery,
 * text the rider their tracking link, and tell the buyer their delivery code: on WhatsApp if it is connected, else by SMS.
 */
export async function dispatchOrder(
  orderId: string,
  from: string,
  riderName: string,
  riderPhone: string,
): Promise<ActionResult> {
  const staff = await requireStaff();
  const name = riderName.trim();
  const phone = riderPhone.trim();
  if (!name) return { ok: false, error: "Rider name is required." };
  if (!phone) return { ok: false, error: "Rider phone is required." };

  const db = await getDb();
  const order = await db.order.findUnique({
    where: { id: orderId },
    select: { status: true, name: true, phone: true, area: true, street: true, delivery: true },
  });
  if (!order) return { ok: false, error: "Order not found." };
  if (order.status !== from) return { ok: false, error: "Someone else updated this order. Refresh." };

  const deliveryId = makeId("DLV", 8);
  const token = await signDeliveryToken(deliveryId);
  const code = makeDeliveryCode();

  const moved = await db.$transaction(async (tx) => {
    const done = await tx.order.updateMany({
      where: { id: orderId, status: from },
      data: { status: "out_for_delivery" },
    });
    if (!done.count) return false;
    await unitsFollowOrder(tx, orderId, "out_for_delivery");
    await tx.delivery.create({
      data: { id: deliveryId, orderId, riderName: name, riderPhone: phone, token, code },
    });
    await tx.statusEvent.create({
      data: {
        id: makeId("EV", 10),
        kind: "order",
        refId: orderId,
        status: "out_for_delivery",
        note: `Rider: ${name} (${phone})`,
        byUserId: staff.id,
      },
    });
    return true;
  });
  if (!moved) return { ok: false, error: "Someone else updated this order. Refresh." };

  const url = baseUrl();
  const riderUrl = `${url}/delivery/${encodeURIComponent(token)}`;

  if (smsEnabled) {
    try {
      await sendSms(phone, `Volt delivery ${orderId}: pick up from our store and deliver to ${order.name} at ${order.street ? order.street + ", " : ""}${order.area}. Open your rider page: ${riderUrl}`);
    } catch { /* logged by sendSms */ }
  }
  after(async () => {
    if (await notifyOrder(orderId, { kind: "on_the_way", rider: name, code })) return;
    if (!smsEnabled) return;
    try {
      await sendSms(order.phone, `Your Volt order ${orderId} is on its way! Your delivery code is ${code}. Give it to the rider when they arrive. Track: ${url}/order/${orderId}/track`);
    } catch { /* logged by sendSms */ }
  });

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
