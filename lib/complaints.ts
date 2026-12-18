import { isEmail, isNigerianPhone, toE164 } from "./validate";

/** What a complaint is about: the help form's choices. */
export const TOPICS = [
  { id: "order", label: "An order I placed" },
  { id: "delivery", label: "Delivery" },
  { id: "device", label: "A fault with my device" },
  { id: "repair", label: "A repair" },
  { id: "refund", label: "Refund or return" },
  { id: "other", label: "Something else" },
] as const;
export type TopicId = (typeof TOPICS)[number]["id"];
export const topicLabel = (id: string) => TOPICS.find((t) => t.id === id)?.label ?? (id === "whatsapp" ? "WhatsApp message" : id);

export const COMPLAINT_STATUSES = ["open", "waiting", "resolved"] as const;
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];
export const complaintStatusLabel = (s: string) => ({ open: "Needs a reply", waiting: "Replied", resolved: "Resolved" })[s] ?? s;

/** VLT-… orders and REP-… repairs. */
const REF = /^(VLT|REP)-[2-9A-HJ-NP-Z]{4,10}$/;

export type ComplaintDraft = { name: string; phone: string; email: string; topic: string; refId: string; message: string };
export type ComplaintErrors = Partial<Record<keyof ComplaintDraft, string>>;
export type CleanComplaint = { name: string; phone: string; email: string | null; topic: TopicId; refId: string | null; message: string };

export function checkComplaint(d: ComplaintDraft): { errors: ComplaintErrors; clean: CleanComplaint | null } {
  const errors: ComplaintErrors = {};
  const name = d.name.trim();
  const ref = d.refId.trim().toUpperCase();
  const message = d.message.trim();
  if (!name) errors.name = "Enter your name.";
  if (!isNigerianPhone(d.phone)) errors.phone = "Enter your phone number, like 0803 412 5590. We reply on WhatsApp or by text.";
  if (d.email.trim() && !isEmail(d.email)) errors.email = "Check the email address, or leave it empty.";
  if (!TOPICS.some((t) => t.id === d.topic)) errors.topic = "Pick what it's about.";
  if (ref && !REF.test(ref)) errors.refId = "Order numbers look like VLT-7KQ2MX. Leave it empty if you don't have one.";
  if (message.length < 10) errors.message = "Tell us a little more, so we can help the first time.";
  else if (message.length > 2000) errors.message = "Keep it under 2,000 characters.";
  if (Object.keys(errors).length) return { errors, clean: null };
  return {
    errors,
    clean: {
      name: name.slice(0, 120),
      phone: toE164(d.phone),
      email: d.email.trim() || null,
      topic: d.topic as TopicId,
      refId: ref || null,
      message,
    },
  };
}

/** "Order VLT-7KQ2MX", or the topic when there's no order. */
export const complaintSubject = (c: { topic: string; refId: string | null }) =>
  c.refId ? `${c.refId.startsWith("REP") ? "Repair" : "Order"} ${c.refId}` : topicLabel(c.topic);

/** What to send for "volt. replied about {{2}}". */
export const replyAbout = (c: { topic: string; refId: string | null }) =>
  c.refId ? `your ${c.refId.startsWith("REP") ? "repair" : "order"} ${c.refId}` : "your message";

/* ---------- WhatsApp settings ---------- */

/** Which WhatsApp messages the shop sends, and where new-complaint alerts go (the owner's own WhatsApp). */
export type NotifySettings = { placed: boolean; onTheWay: boolean; delivered: boolean; complaintAlerts: boolean; alertTo: string | null };
export const DEFAULT_NOTIFY: NotifySettings = { placed: true, onTheWay: true, delivered: true, complaintAlerts: true, alertTo: null };

export function readNotify(v: unknown): NotifySettings {
  const o = (v && typeof v === "object" ? v : {}) as Partial<NotifySettings>;
  const bool = (k: keyof Omit<NotifySettings, "alertTo">) => (typeof o[k] === "boolean" ? o[k] : DEFAULT_NOTIFY[k]);
  return {
    placed: bool("placed"),
    onTheWay: bool("onTheWay"),
    delivered: bool("delivered"),
    complaintAlerts: bool("complaintAlerts"),
    alertTo: typeof o.alertTo === "string" && o.alertTo ? o.alertTo : null,
  };
}

export type NotifyDraft = Omit<NotifySettings, "alertTo"> & { alertTo: string };
export function checkNotify(d: NotifyDraft): { errors: Partial<Record<keyof NotifyDraft, string>>; clean: NotifySettings } {
  const errors: Partial<Record<keyof NotifyDraft, string>> = {};
  const blank = !d.alertTo.trim();
  if (!blank && !isNigerianPhone(d.alertTo)) errors.alertTo = "Enter an 11-digit number, like 0803 412 5590.";
  return {
    errors,
    clean: {
      placed: !!d.placed,
      onTheWay: !!d.onTheWay,
      delivered: !!d.delivered,
      complaintAlerts: !!d.complaintAlerts,
      alertTo: blank || errors.alertTo ? null : toE164(d.alertTo),
    },
  };
}
