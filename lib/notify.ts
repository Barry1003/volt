import "server-only";
import { getDb } from "@/db";
import type { CartItem } from "./cart-math";
import { complaintSubject, readNotify, type NotifySettings } from "./complaints";
import { makeId } from "./ids";
import { safeRead } from "./stock";
import { getStoreInfo } from "./store-server";
import { sendTemplate, whatsappEnabled, type SendResult } from "./whatsapp";
import { fillTemplate, type TemplateName } from "./whatsapp-templates";

export const baseUrl = () => (process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000").replace(/\/$/, "");

/** Which WhatsApp messages the owner wants sent (Console > Settings > WhatsApp). */
export async function getNotifySettings(): Promise<NotifySettings> {
  const r = await safeRead("storeSettings", null, async () => (await getDb()).storeSettings.findUnique({ where: { id: 1 }, select: { notify: true } }));
  return readNotify(r?.notify);
}

/**
 * Sends one template message and writes it to the log, whatever happens: with WhatsApp not set up it is logged
 * as "skipped", so the console can show what would have gone out. Never throws.
 */
export async function sendLogged(to: string, name: TemplateName, params: string[], kind: string, refId: string | null): Promise<SendResult> {
  let r: SendResult;
  try {
    r = await sendTemplate(to, name, params);
  } catch (e) {
    r = { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
  if (!whatsappEnabled && process.env.NODE_ENV !== "production") console.log(`[whatsapp] would send ${name} to ${to}: ${fillTemplate(name, params)}`);
  try {
    const db = await getDb();
    await db.whatsappLog.create({
      data: {
        id: makeId("WA", 10),
        to,
        template: name,
        kind,
        refId,
        status: r.ok ? "sent" : r.skipped ? "skipped" : "failed",
        error: r.ok ? null : r.error.slice(0, 300),
        waId: r.ok ? r.id : null,
      },
    });
  } catch (e) {
    console.error("[whatsapp] couldn't log a message:", e);
  }
  return r;
}

export type OrderEvent = { kind: "placed" } | { kind: "on_the_way"; rider: string; code: string } | { kind: "ready" } | { kind: "delivered" };

/** "iPhone 15 Pro Max", or "iPhone 15 Pro Max and 2 more". */
function itemsSummary(items: CartItem[]) {
  const first = items[0]?.name ?? "your items";
  const more = items.reduce((n, i) => n + i.qty, 0) - 1;
  return more > 0 ? `${first} and ${more} more` : first;
}

/**
 * Tells the customer on WhatsApp that their order moved, if the owner has that message switched on.
 * Returns whether WhatsApp took it, so a caller with an SMS can send that instead. Never throws.
 */
export async function notifyOrder(orderId: string, e: OrderEvent): Promise<boolean> {
  try {
    const settings = await getNotifySettings();
    const on = e.kind === "placed" ? settings.placed : e.kind === "delivered" ? settings.delivered : settings.onTheWay;
    if (!on) return false;
    const db = await getDb();
    const o = await db.order.findUnique({ where: { id: orderId }, select: { name: true, phone: true, items: true } });
    if (!o) return false;
    const first = o.name.trim().split(/\s+/)[0] ?? o.name;
    const url = baseUrl();
    const [name, params]: [TemplateName, string[]] =
      e.kind === "placed"
        ? ["volt_order_placed", [first, orderId, itemsSummary(o.items as unknown as CartItem[]), `${url}/order/${orderId}`]]
        : e.kind === "on_the_way"
          ? ["volt_order_on_the_way", [orderId, e.rider, `${url}/order/${orderId}/track`, e.code]]
          : e.kind === "ready"
            ? ["volt_order_ready", [orderId, (await getStoreInfo()).contact.address ?? "our store"]]
            : ["volt_order_delivered", [orderId]];
    const r = await sendLogged(o.phone, name, params, `order_${e.kind}`, orderId);
    return r.ok;
  } catch (err) {
    console.error("[whatsapp] order message failed:", err);
    return false;
  }
}

/** Alerts the owner's own WhatsApp about a new complaint, if they asked for alerts. Never throws. */
export async function alertNewComplaint(c: { id: string; name: string; topic: string; refId: string | null; message: string }) {
  try {
    const s = await getNotifySettings();
    if (!s.complaintAlerts || !s.alertTo) return;
    await sendLogged(
      s.alertTo,
      "volt_new_complaint",
      [c.name, complaintSubject(c), c.message, `${baseUrl()}/console/complaints?open=${c.id}`],
      "complaint_alert",
      c.id,
    );
  } catch (err) {
    console.error("[whatsapp] complaint alert failed:", err);
  }
}
