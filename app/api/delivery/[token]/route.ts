import { after } from "next/server";
import { getDb } from "@/db";
import { verifyDeliveryToken } from "@/lib/delivery-token";
import { makeId } from "@/lib/ids";
import { notifyOrder } from "@/lib/notify";
import { DELIVERY_FLOW, type DeliveryStatus } from "@/lib/status";

async function resolveDelivery(token: string) {
  const deliveryId = await verifyDeliveryToken(token);
  if (!deliveryId) return null;
  const db = await getDb();
  return db.delivery.findUnique({
    where: { id: deliveryId },
    include: {
      order: { select: { id: true, name: true, phone: true, area: true, street: true, state: true, items: true, total: true, method: true, speed: true } },
    },
  });
}

/** Rider fetches delivery details. */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const d = await resolveDelivery(token);
  if (!d) return Response.json({ error: "Invalid or expired link." }, { status: 404 });

  return Response.json({
    id: d.id,
    status: d.status,
    code: d.code,
    riderName: d.riderName,
    assignedAt: d.assignedAt,
    order: {
      id: d.order.id,
      customerName: d.order.name,
      customerPhone: d.order.phone,
      area: d.order.area,
      street: d.order.street,
      state: d.order.state,
      items: d.order.items,
      total: d.order.total,
      method: d.order.method,
      speed: d.order.speed,
    },
  });
}

/** Rider advances delivery status. */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const deliveryId = await verifyDeliveryToken(token);
  if (!deliveryId) return Response.json({ error: "Invalid or expired link." }, { status: 404 });

  const body = await req.json().catch(() => null);
  if (!body?.status) return Response.json({ error: "Missing status." }, { status: 400 });
  const to = body.status as string;
  if (!DELIVERY_FLOW.includes(to as DeliveryStatus)) {
    return Response.json({ error: "Invalid status." }, { status: 400 });
  }

  const db = await getDb();
  const d = await db.delivery.findUnique({ where: { id: deliveryId }, select: { status: true, orderId: true } });
  if (!d) return Response.json({ error: "Delivery not found." }, { status: 404 });

  const fromIdx = DELIVERY_FLOW.indexOf(d.status as DeliveryStatus);
  const toIdx = DELIVERY_FLOW.indexOf(to as DeliveryStatus);
  if (toIdx <= fromIdx) return Response.json({ error: "Can only move forward." }, { status: 400 });

  const now = new Date();
  const updateData: Record<string, unknown> = { status: to };
  if (to === "picked_up") updateData.pickedUpAt = now;
  if (to === "delivered") updateData.deliveredAt = now;

  let delivered = false;
  await db.$transaction(async (tx) => {
    await tx.delivery.update({ where: { id: deliveryId }, data: updateData });
    await tx.statusEvent.create({
      data: { id: makeId("EV", 10), kind: "delivery", refId: d.orderId, status: to, note: `Rider update` },
    });
    if (to === "delivered") {
      delivered = (await tx.order.updateMany({ where: { id: d.orderId, status: "out_for_delivery" }, data: { status: "delivered" } })).count > 0;
      await tx.statusEvent.create({
        data: { id: makeId("EV", 10), kind: "order", refId: d.orderId, status: "delivered", note: "Confirmed by rider" },
      });
    }
  });

  if (delivered) after(() => notifyOrder(d.orderId, { kind: "delivered" }));
  return Response.json({ ok: true, status: to });
}
