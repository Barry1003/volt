import { accountsEnabled } from "@/db";
import { checkComplaint, type ComplaintDraft } from "@/lib/complaints";
import { createComplaint } from "@/lib/complaints-server";
import { rateLimit } from "@/lib/rate-limit";
import { currentUser, json, off } from "@/lib/session-server";

/** A complaint from the help form. Answers with the customer's private link to it. */
export async function POST(req: Request) {
  if (!accountsEnabled) return off();
  const blocked = rateLimit(req, 5);
  if (blocked) return blocked;
  const b = (await req.json().catch(() => null)) as Partial<Record<keyof ComplaintDraft, unknown>> | null;
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const draft: ComplaintDraft = { name: str(b?.name), phone: str(b?.phone), email: str(b?.email), topic: str(b?.topic), refId: str(b?.refId), message: str(b?.message) };
  const { errors, clean } = checkComplaint(draft);
  if (!clean) return json({ message: "Check the form.", errors }, 400);
  const user = await currentUser(req);
  const { id, token } = await createComplaint(clean, user?.id ?? null);
  return json({ id, token }, 201);
}
