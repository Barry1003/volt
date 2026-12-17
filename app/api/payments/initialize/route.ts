import { z } from "zod";
import { accountsEnabled, getDb } from "@/db";
import { callbackUrl, initializeTransaction, nairaToKobo, paystackEnabled } from "@/lib/paystack";
import { json, off } from "@/lib/session-server";

const Body = z.object({
  orderId: z.string().min(1).max(40),
});

/**
 * Initializes a Paystack transaction for an existing order.
 * Returns `{ authorization_url }` — the client redirects there.
 */
export async function POST(req: Request) {
  if (!accountsEnabled) return off();
  if (!paystackEnabled) return json({ message: "Payments are not configured yet." }, 503);

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ message: "Missing or invalid orderId." }, 400);

  const { orderId } = parsed.data;
  const db = await getDb();
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return json({ message: "Order not found." }, 404);
  if (order.paymentVerified) return json({ message: "This order is already paid." }, 400);

  // Decide which Paystack channels to offer based on payment method.
  const channels: string[] | undefined =
    order.method === "transfer" ? ["bank_transfer"] : order.method === "card" ? ["card"] : undefined;

  const itemsSummary = (order.items as { name: string; qty: number }[])
    .map((i) => `${i.qty}x ${i.name}`)
    .join(", ");

  const result = await initializeTransaction({
    amount: nairaToKobo(order.total),
    email: order.email,
    reference: order.id,
    callbackUrl: callbackUrl(),
    metadata: {
      order_id: order.id,
      items_summary: itemsSummary.slice(0, 500),
    },
    channels,
  });

  // Store the payment reference on the order.
  await db.order.update({
    where: { id: orderId },
    data: { paymentRef: result.reference },
  });

  return json({ authorization_url: result.authorization_url }, 200);
}
