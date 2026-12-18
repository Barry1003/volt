"use server";

import { refresh } from "next/cache";
import { getDb } from "@/db";
import { COMPLAINT_STATUSES, replyAbout } from "@/lib/complaints";
import { makeId } from "@/lib/ids";
import { requireStaff } from "@/lib/staff";
import { sendTemplate, sendText, whatsappEnabled } from "@/lib/whatsapp";
import { inWindow } from "@/lib/whatsapp-webhook";
import type { ActionResult } from "./actions";

/**
 * The owner's reply. With WhatsApp set up it goes straight to the customer's WhatsApp: as a normal message within
 * 24 hours of their last WhatsApp message, otherwise inside the approved reply template. Without it (`via: "wa_link"`)
 * the console has already opened the owner's own WhatsApp with the reply typed in; here it is only saved.
 * Either way the customer also sees it on their complaint page.
 */
export async function replyToComplaint(id: string, text: string, via: "api" | "wa_link"): Promise<ActionResult & { warning?: string }> {
  const staff = await requireStaff();
  const body = text.trim();
  if (body.length < 2) return { ok: false, error: "Type a reply first." };
  if (body.length > 2000) return { ok: false, error: "Keep it under 2,000 characters." };
  const db = await getDb();
  const c = await db.complaint.findUnique({ where: { id }, select: { name: true, phone: true, topic: true, refId: true, lastInboundAt: true } });
  if (!c) return { ok: false, error: "That complaint is gone. Refresh the page." };

  let waId: string | null = null;
  let waStatus: string | null = null;
  let warning: string | undefined;
  let sentVia: string = via === "wa_link" ? "wa_link" : "saved";
  if (via === "api" && whatsappEnabled) {
    const r = inWindow(c.lastInboundAt)
      ? await sendText(c.phone, body)
      : await sendTemplate(c.phone, "volt_complaint_reply", [c.name.split(" ")[0] ?? c.name, replyAbout(c), body]);
    sentVia = "whatsapp";
    if (r.ok) {
      waId = r.id;
      waStatus = "sent";
    } else {
      waStatus = "failed";
      warning = `Saved, but WhatsApp didn't take it: ${r.error}. The customer can still read it on their complaint page.`;
    }
  }

  await db.$transaction([
    db.complaintMessage.create({ data: { id: makeId("CM", 10), complaintId: id, author: "store", body, via: sentVia, byName: staff.name, waId, waStatus } }),
    db.complaint.update({ where: { id }, data: { status: "waiting", unread: false, lastAt: new Date() } }),
  ]);
  refresh();
  return { ok: true, warning };
}

export async function setComplaintStatus(id: string, status: string): Promise<ActionResult> {
  await requireStaff();
  if (!(COMPLAINT_STATUSES as readonly string[]).includes(status)) return { ok: false, error: "That isn't a complaint status." };
  const db = await getDb();
  const done = await db.complaint.updateMany({ where: { id }, data: { status, unread: false } });
  if (!done.count) return { ok: false, error: "That complaint is gone. Refresh the page." };
  refresh();
  return { ok: true };
}

/** Opening a complaint marks it read. */
export async function markComplaintRead(id: string): Promise<void> {
  await requireStaff();
  const db = await getDb();
  const done = await db.complaint.updateMany({ where: { id, unread: true }, data: { unread: false } });
  if (done.count) refresh();
}
