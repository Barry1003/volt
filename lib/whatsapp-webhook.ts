/** Reads what Meta's WhatsApp webhook sends: customer messages, and how far our messages got. */

export type Inbound = { waId: string; from: string; name: string | null; text: string; at: Date };
export type Receipt = { waId: string; status: "sent" | "delivered" | "read" | "failed"; error: string | null };

type Value = {
  metadata?: { phone_number_id?: string };
  contacts?: { wa_id?: string; profile?: { name?: string } }[];
  messages?: {
    id?: string;
    from?: string;
    timestamp?: string;
    type?: string;
    text?: { body?: string };
    button?: { text?: string };
    interactive?: { button_reply?: { title?: string }; list_reply?: { title?: string } };
    image?: { caption?: string };
    video?: { caption?: string };
    document?: { caption?: string; filename?: string };
  }[];
  statuses?: { id?: string; status?: string; errors?: { title?: string; message?: string; error_data?: { details?: string } }[] }[];
};

/** Stands in for what we can't show in the console yet (photos, voice notes…), so the owner knows to look on the phone. */
const MEDIA: Record<string, string> = {
  image: "[Photo]",
  video: "[Video]",
  audio: "[Voice note]",
  document: "[Document]",
  sticker: "[Sticker]",
  location: "[Location]",
  contacts: "[Contact card]",
};

export function parseWebhook(body: unknown, phoneNumberId?: string): { inbound: Inbound[]; receipts: Receipt[] } {
  const inbound: Inbound[] = [];
  const receipts: Receipt[] = [];
  const b = body as { object?: string; entry?: { changes?: { field?: string; value?: Value }[] }[] } | null;
  if (b?.object !== "whatsapp_business_account" || !Array.isArray(b.entry)) return { inbound, receipts };
  for (const entry of b.entry) {
    for (const change of entry.changes ?? []) {
      if (change.field !== "messages" || !change.value) continue;
      const v = change.value;
      // One Meta app can serve several numbers: only take this shop's.
      if (phoneNumberId && v.metadata?.phone_number_id && v.metadata.phone_number_id !== phoneNumberId) continue;
      for (const m of v.messages ?? []) {
        if (!m.id || !m.from) continue;
        const name = v.contacts?.find((c) => c.wa_id === m.from)?.profile?.name ?? null;
        const caption = m.image?.caption ?? m.video?.caption ?? m.document?.caption ?? m.document?.filename;
        const text =
          m.text?.body ??
          m.button?.text ??
          m.interactive?.button_reply?.title ??
          m.interactive?.list_reply?.title ??
          [MEDIA[m.type ?? ""] ?? "[A message the console can't show]", caption].filter(Boolean).join(" ");
        const secs = Number(m.timestamp);
        inbound.push({ waId: m.id, from: `+${m.from.replace(/\D/g, "")}`, name, text: text.slice(0, 4000), at: Number.isFinite(secs) && secs > 0 ? new Date(secs * 1000) : new Date() });
      }
      for (const s of v.statuses ?? []) {
        if (!s.id || !["sent", "delivered", "read", "failed"].includes(s.status ?? "")) continue;
        const e = s.errors?.[0];
        receipts.push({ waId: s.id, status: s.status as Receipt["status"], error: e ? (e.error_data?.details ?? e.message ?? e.title ?? "Failed") : null });
      }
    }
  }
  return { inbound, receipts };
}

/** Receipts arrive out of order: never move a message back from read to delivered. */
const RANK = { sent: 1, delivered: 2, read: 3, failed: 4 } as const;
export const receiptMovesOn = (current: string | null, next: Receipt["status"]) => RANK[next] > (RANK[current as keyof typeof RANK] ?? 0);

/** A free-form WhatsApp reply only reaches the customer within 24 hours of their last message. */
export const WINDOW_MS = 24 * 60 * 60 * 1000;
export const inWindow = (lastInbound: Date | null, now = new Date()) => !!lastInbound && now.getTime() - lastInbound.getTime() < WINDOW_MS - 60_000;
