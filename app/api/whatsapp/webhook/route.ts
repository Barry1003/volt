import { accountsEnabled } from "@/db";
import { applyReceipt, receiveWhatsapp } from "@/lib/complaints-server";
import { validSignature, verifyTokenMatches, whatsappInbound } from "@/lib/whatsapp";
import { parseWebhook } from "@/lib/whatsapp-webhook";

/** Meta's check when the webhook URL is saved in the app's WhatsApp settings: echo the challenge if the verify token matches. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  if (q.get("hub.mode") === "subscribe" && verifyTokenMatches(q.get("hub.verify_token"))) {
    return new Response(q.get("hub.challenge") ?? "", { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return new Response("Forbidden", { status: 403 });
}

/**
 * Customer messages and delivery receipts. Only calls signed with the app secret are read.
 * Answers 200 once the batch is saved; on a database error it answers 500 so Meta sends it again.
 */
export async function POST(req: Request) {
  if (!whatsappInbound || !accountsEnabled) return new Response("Not set up", { status: 404 });
  const raw = await req.text();
  if (!validSignature(raw, req.headers.get("x-hub-signature-256"))) return new Response("Bad signature", { status: 401 });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }
  const { inbound, receipts } = parseWebhook(body, process.env.WHATSAPP_PHONE_NUMBER_ID);
  try {
    for (const m of inbound) await receiveWhatsapp(m);
    for (const r of receipts) await applyReceipt(r);
  } catch (e) {
    console.error("[whatsapp] webhook failed:", e);
    return new Response("Try again", { status: 500 });
  }
  return new Response("OK", { status: 200 });
}
