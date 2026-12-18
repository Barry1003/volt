import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { paramCount, TEMPLATE_LANGUAGE, templateValue, type TemplateName } from "./whatsapp-templates";

/**
 * WhatsApp through Meta's WhatsApp Business Cloud API (https://developers.facebook.com/documentation/business-messaging/whatsapp).
 *
 * Needs, in the hosting settings (never in the repo):
 * - WHATSAPP_TOKEN: a permanent System User access token with whatsapp_business_messaging
 * - WHATSAPP_PHONE_NUMBER_ID: the id of the business phone number (not the number itself)
 * - WHATSAPP_APP_SECRET: the Meta app's secret, to check that webhook calls really come from Meta
 * - WHATSAPP_VERIFY_TOKEN: any long random text, typed into the app's webhook settings too
 * - WHATSAPP_BUSINESS_ACCOUNT_ID: only for `npm run whatsapp:templates`
 * - WHATSAPP_API_VERSION: optional, defaults to v26.0
 *
 * Until the token and number id are set, `whatsappEnabled` is false: nothing is sent, each message is logged as
 * "skipped", and the console falls back to wa.me links the owner sends from their own phone.
 */

const token = process.env.WHATSAPP_TOKEN ?? "";
const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID ?? "";
const version = process.env.WHATSAPP_API_VERSION || "v26.0";

export const whatsappEnabled = token.length > 0 && phoneNumberId.length > 0;
/** Customers can message the shop's API number and land in the complaints inbox. */
export const whatsappInbound = whatsappEnabled && !!process.env.WHATSAPP_APP_SECRET && !!process.env.WHATSAPP_VERIFY_TOKEN;

export type SendResult = { ok: true; id: string } | { ok: false; error: string; skipped?: boolean };

/** "+2348031234567" → "2348031234567": the API wants digits only. */
const digits = (e164: string) => e164.replace(/\D/g, "");

async function post(payload: Record<string, unknown>): Promise<SendResult> {
  if (!whatsappEnabled) return { ok: false, error: "WhatsApp isn't set up yet.", skipped: true };
  try {
    const res = await fetch(`https://graph.facebook.com/${version}/${phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", ...payload }),
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await res.json().catch(() => null)) as { messages?: { id: string }[]; error?: { message?: string; code?: number } } | null;
    const id = body?.messages?.[0]?.id;
    if (!res.ok || !id) {
      const error = body?.error?.message ? `${body.error.message}${body.error.code ? ` (${body.error.code})` : ""}` : `WhatsApp answered ${res.status}`;
      console.error(`[whatsapp] send failed: ${error}`);
      return { ok: false, error };
    }
    return { ok: true, id };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    console.error(`[whatsapp] send failed: ${error}`);
    return { ok: false, error };
  }
}

/** A message from one of the approved templates (lib/whatsapp-templates.ts). Works at any time. */
export function sendTemplate(to: string, name: TemplateName, params: string[]): Promise<SendResult> {
  if (params.length !== paramCount(name)) throw new Error(`${name} takes ${paramCount(name)} values, got ${params.length}.`);
  return post({
    to: digits(to),
    type: "template",
    template: {
      name,
      language: { code: TEMPLATE_LANGUAGE },
      components: params.length ? [{ type: "body", parameters: params.map((p) => ({ type: "text", text: templateValue(p) })) }] : [],
    },
  });
}

/** A free-form message. WhatsApp only delivers these within 24 hours of the customer's last message to the shop. */
export function sendText(to: string, body: string): Promise<SendResult> {
  return post({ to: digits(to), type: "text", text: { body: body.slice(0, 4096), preview_url: false } });
}

/** True when `signature` (the X-Hub-Signature-256 header) is Meta's HMAC of the raw body with the app secret. */
export function validSignature(raw: string, signature: string | null): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret || !signature?.startsWith("sha256=")) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(raw, "utf8").digest("hex"));
  const got = Buffer.from(signature.slice(7));
  return got.length === expected.length && timingSafeEqual(got, expected);
}

/** The webhook handshake: Meta calls with the verify token once, when the webhook URL is saved. */
export const verifyTokenMatches = (t: string | null) => !!process.env.WHATSAPP_VERIFY_TOKEN && t === process.env.WHATSAPP_VERIFY_TOKEN;
