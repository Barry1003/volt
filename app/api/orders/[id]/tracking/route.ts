import { getDb } from "@/db";

/** Buyer polls for live tracking data: delivery status, rider info, latest location. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await getDb();

  const order = await db.order.findUnique({
    where: { id },
    select: {
      status: true,
      deliveryTracking: {
        select: {
          status: true,
          riderName: true,
          riderPhone: true,
          code: true,
          assignedAt: true,
          pickedUpAt: true,
          deliveredAt: true,
          locations: {
            orderBy: { at: "desc" },
            take: 1,
            select: { lat: true, lng: true, at: true },
          },
        },
      },
    },
  });

  if (!order) return Response.json({ error: "Order not found." }, { status: 404 });
  if (!order.deliveryTracking) {
    return Response.json({ orderStatus: order.status, delivery: null });
  }

  const d = order.deliveryTracking;
  const latestLocation = d.locations[0] ?? null;

  return Response.json({
    orderStatus: order.status,
    delivery: {
      status: d.status,
      riderName: d.riderName,
      riderPhone: d.riderPhone,
      code: d.code,
      assignedAt: d.assignedAt,
      pickedUpAt: d.pickedUpAt,
      deliveredAt: d.deliveredAt,
      location: latestLocation,
    },
  });
}
