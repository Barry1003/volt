import "server-only";
import { after } from "next/server";
import { getDb } from "@/db";
import { signDeliveryToken, verifyDeliveryToken } from "./delivery-token";
import { makeId } from "./ids";
import { alertNewComplaint } from "./notify";
import type { CleanComplaint } from "./complaints";
import { receiptMovesOn, type Inbound, type Receipt } from "./whatsapp-webhook";

/** The customer's link to their complaint: the id, signed, so nobody can read someone else's by guessing ids. */
export const complaintToken = (id: string) => signDeliveryToken(id);
export async function complaintFromToken(token: string) {
  const id = await verifyDeliveryToken(token);
  return id?.startsWith("CMP-") ? id : null;
}

/** A complaint from the help form. The owner is alerted on WhatsApp after the response is sent. */
export async function createComplaint(c: CleanComplaint, userId: string | null) {
  const db = await getDb();
  const id = makeId("CMP");
  await db.complaint.create({
    data: {
      id,
      userId,
      name: c.name,
      phone: c.phone,
      email: c.email,
      topic: c.topic,
      refId: c.refId,
      source: "web",
      messages: { create: { id: makeId("CM", 10), author: "customer", body: c.message, via: "web" } },
    },
  });
  after(() => alertNewComplaint({ id, name: c.name, topic: c.topic, refId: c.refId, message: c.message }));
  return { id, token: await complaintToken(id) };
}

/** A follow-up from the customer's complaint page. Reopens it. */
export async function addCustomerMessage(id: string, body: string) {
  const db = await getDb();
  await db.$transaction([
    db.complaintMessage.create({ data: { id: makeId("CM", 10), complaintId: id, author: "customer", body, via: "web" } }),
    db.complaint.update({ where: { id }, data: { status: "open", unread: true, lastAt: new Date() } }),
  ]);
}

/**
 * A customer's WhatsApp message to the shop's number. It joins their latest complaint that isn't resolved, or starts
 * a new one (and alerts the owner). Meta retries webhooks, so a message already saved is skipped.
 */
export async function receiveWhatsapp(m: Inbound) {
  const db = await getDb();
  if (await db.complaintMessage.findUnique({ where: { waId: m.waId }, select: { id: true } })) return;
  const open = await db.complaint.findFirst({ where: { phone: m.from, status: { not: "resolved" } }, orderBy: { lastAt: "desc" }, select: { id: true } });
  const message = { id: makeId("CM", 10), author: "customer", body: m.text, via: "whatsapp", waId: m.waId, at: m.at };
  if (open) {
    await db.complaint.update({
      where: { id: open.id },
      data: { status: "open", unread: true, lastAt: m.at, lastInboundAt: m.at, messages: { create: message } },
    });
    return;
  }
  // Someone who has written before keeps their name from last time, if WhatsApp didn't send one.
  const before = m.name ? null : await db.complaint.findFirst({ where: { phone: m.from }, orderBy: { createdAt: "desc" }, select: { name: true, userId: true } });
  const user = await db.user.findFirst({ where: { phoneNumber: m.from }, select: { id: true, name: true } });
  const name = m.name ?? before?.name ?? user?.name ?? "WhatsApp customer";
  const ref = m.text.toUpperCase().match(/\b(VLT|REP)-[2-9A-HJ-NP-Z]{4,10}\b/)?.[0] ?? null;
  const id = makeId("CMP");
  await db.complaint.create({
    data: {
      id,
      userId: user?.id ?? before?.userId ?? null,
      name,
      phone: m.from,
      topic: "whatsapp",
      refId: ref,
      source: "whatsapp",
      lastInboundAt: m.at,
      createdAt: m.at,
      lastAt: m.at,
      messages: { create: message },
    },
  });
  await alertNewComplaint({ id, name, topic: "whatsapp", refId: ref, message: m.text });
}

/** Moves our own messages on: sent, delivered, read, or failed with why. */
export async function applyReceipt(r: Receipt) {
  const db = await getDb();
  const msg = await db.complaintMessage.findUnique({ where: { waId: r.waId }, select: { id: true, waStatus: true } });
  if (msg) {
    if (receiptMovesOn(msg.waStatus, r.status)) await db.complaintMessage.update({ where: { id: msg.id }, data: { waStatus: r.status } });
    return;
  }
  const log = await db.whatsappLog.findUnique({ where: { waId: r.waId }, select: { id: true, status: true } });
  if (log && receiptMovesOn(log.status, r.status)) await db.whatsappLog.update({ where: { id: log.id }, data: { status: r.status, error: r.error?.slice(0, 300) ?? null } });
}
