import { getDb } from "@/db";
import { verifyDeliveryToken } from "@/lib/delivery-token";
import { makeId } from "@/lib/ids";

/** Rider pushes a GPS coordinate. */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const deliveryId = await verifyDeliveryToken(token);
  if (!deliveryId) return Response.json({ error: "Invalid link." }, { status: 404 });

  const body = await req.json().catch(() => null);
  const lat = Number(body?.lat);
  const lng = Number(body?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return Response.json({ error: "Invalid coordinates." }, { status: 400 });
  }

  const db = await getDb();
  const d = await db.delivery.findUnique({ where: { id: deliveryId }, select: { status: true } });
  if (!d || d.status === "delivered") {
    return Response.json({ error: "Delivery is not active." }, { status: 400 });
  }

  await db.locationUpdate.create({
    data: { id: makeId("LOC", 10), deliveryId, lat, lng },
  });

  return Response.json({ ok: true });
}
