import { accountsEnabled, getDb } from "@/db";
import { addCustomerMessage, complaintFromToken } from "@/lib/complaints-server";
import { rateLimit } from "@/lib/rate-limit";
import { json, off } from "@/lib/session-server";

/** The customer adds to their complaint from its page. */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  if (!accountsEnabled) return off();
  const blocked = rateLimit(req, 10);
  if (blocked) return blocked;
  const id = await complaintFromToken(decodeURIComponent((await params).token));
  if (!id) return json({ message: "That link doesn't work. Send a new message from the help page." }, 404);
  const b = (await req.json().catch(() => null)) as { message?: unknown } | null;
  const message = typeof b?.message === "string" ? b.message.trim() : "";
  if (message.length < 2) return json({ message: "Type a message first." }, 400);
  if (message.length > 2000) return json({ message: "Keep it under 2,000 characters." }, 400);
  const db = await getDb();
  if (!(await db.complaint.findUnique({ where: { id }, select: { id: true } }))) return json({ message: "We couldn't find that complaint." }, 404);
  await addCustomerMessage(id, message);
  return json({ ok: true });
}
