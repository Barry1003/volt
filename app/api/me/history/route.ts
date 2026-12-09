import { accountsEnabled, getDb } from "@/db";
import { currentUser, json, off } from "@/lib/session-server";

/** Orders and repair bookings made while signed in, newest first. */
export async function GET(req: Request) {
  if (!accountsEnabled) return off();
  const user = await currentUser(req);
  if (!user) return json({ message: "Sign in to see your orders." }, 401);
  const db = await getDb();
  const [orders, repairs] = await Promise.all([
    db.order.findMany({ where: { userId: user.id }, orderBy: { placedAt: "desc" }, take: 50 }),
    db.repairBooking.findMany({ where: { userId: user.id }, orderBy: { bookedAt: "desc" }, take: 50 }),
  ]);
  return json({ orders, repairs });
}
