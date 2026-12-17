import { accountsEnabled, getDb } from "@/db";
import { paystackEnabled, verifyTransaction } from "@/lib/paystack";

const siteUrl = () => process.env.BETTER_AUTH_URL ?? "";

/**
 * Paystack redirects the customer here after payment with ?reference=xxx&trxref=xxx.
 * We verify the transaction and redirect to the order page.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const reference = searchParams.get("reference") || searchParams.get("trxref");

  if (!reference) {
    return Response.redirect(`${siteUrl()}/`, 302);
  }

  // If Paystack or accounts are off, just redirect to the order page.
  if (!accountsEnabled || !paystackEnabled) {
    return Response.redirect(`${siteUrl()}/order/${encodeURIComponent(reference)}`, 302);
  }

  try {
    const result = await verifyTransaction(reference);
    const db = await getDb();

    if (result.status === "success") {
      await db.order.updateMany({
        where: { id: reference, paymentVerified: false },
        data: {
          paymentVerified: true,
          paymentRef: reference,
          paidAt: result.paid_at ? new Date(result.paid_at) : new Date(),
        },
      });
      return Response.redirect(`${siteUrl()}/order/${encodeURIComponent(reference)}`, 302);
    }

    // Payment was not successful.
    return Response.redirect(`${siteUrl()}/order/${encodeURIComponent(reference)}?payment=failed`, 302);
  } catch (e) {
    console.error("[payments/verify] Paystack verification error:", e);
    return Response.redirect(`${siteUrl()}/order/${encodeURIComponent(reference)}?payment=failed`, 302);
  }
}
