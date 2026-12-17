import { z } from "zod";
import { accountsEnabled, getDb } from "@/db";
import { currentUser, json, off } from "@/lib/session-server";
import { rateLimit } from "@/lib/rate-limit";
import { isNigerianPhone } from "@/lib/validate";

const Booking = z.object({
  id: z.string().regex(/^REP-[2-9A-HJ-NP-Z]{4,10}$/),
  name: z.string().trim().min(1).max(120),
  phone: z.string().refine(isNigerianPhone),
  device: z.string().min(1).max(120),
  problem: z.string().min(1).max(120),
  price: z.number().int().min(0),
  method: z.enum(["walkin", "pickup"]),
  address: z.string().max(300).optional(),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slot: z.string().max(20),
  ready: z.string().max(40),
});

export async function POST(req: Request) {
  if (!accountsEnabled) return off();
  const blocked = rateLimit(req, 10);
  if (blocked) return blocked;
  const parsed = Booking.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ message: "That booking doesn't look right." }, 400);
  const user = await currentUser(req);
  const db = await getDb();
  // Sent twice (a retry): the first one stands.
  await db.repairBooking.createMany({ data: [{ ...parsed.data, userId: user?.id ?? null }], skipDuplicates: true });
  return json({ id: parsed.data.id }, 201);
}
