import { accountsEnabled, getDb } from "@/db";
import { sendEmail } from "@/lib/email";
import { paymentReceivedEmail } from "@/lib/email-templates";
import { paystackEnabled, validSignature, verifyTransaction } from "@/lib/paystack";

/**
 * Paystack webhook handler. Paystack sends POST requests here for events like charge.success.
 * The signature is validated using HMAC SHA-512 with the secret key.
 * Always returns 200 quickly — Paystack retries on non-200.
 */
export async function POST(req: Request) {
  if (!accountsEnabled || !paystackEnabled) {
    return new Response("OK", { status: 200 });
  }

  const signature = req.headers.get("x-paystack-signature") ?? "";
  const body = await req.text();

  // Validate the webhook signature.
  if (!signature || !(await validSignature(body, signature))) {
    return new Response("Invalid signature", { status: 400 });
  }

  let event: { event: string; data: { reference: string; status: string; paid_at?: string } };
  try {
    event = JSON.parse(body);
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }

  // We only act on charge.success; other events are acknowledged and ignored.
  if (event.event === "charge.success") {
    try {
      const reference = event.data.reference;
      // Double-check with Paystack's verify endpoint for extra safety.
      const result = await verifyTransaction(reference);
      if (result.status === "success") {
        const db = await getDb();
        const updated = await db.order.updateMany({
          where: { id: reference, paymentVerified: false },
          data: {
            paymentVerified: true,
            paymentRef: reference,
            paidAt: result.paid_at ? new Date(result.paid_at) : new Date(),
          },
        });
        if (updated.count > 0) {
          const order = await db.order.findUnique({ where: { id: reference } });
          if (order) {
            const items = order.items as { name: string; grade: string; variant: string; price: number; qty: number }[];
            const emailData = {
              orderId: order.id, name: order.name, items,
              subtotal: order.subtotal, delivery: order.delivery,
              discount: order.discount, total: order.total,
              speed: order.speed, area: order.area,
            };
            const { subject, html } = paymentReceivedEmail(emailData);
            sendEmail({ to: order.email, subject, html }).catch((err) => console.error("[email] payment confirmation failed:", err));
          }
        }
      }
    } catch (e) {
      // Log but still return 200 — we don't want Paystack to keep retrying a broken order.
      console.error("[payments/webhook] Error processing charge.success:", e);
    }
  }

  return new Response("OK", { status: 200 });
}
