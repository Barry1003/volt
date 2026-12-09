import { desc, eq } from "drizzle-orm";
import { accountsEnabled, getDb } from "@/db";
import { order, repairBooking } from "@/db/schema";
import { currentUser, json, off } from "@/lib/session-server";

/** Orders and repair bookings made while signed in, newest first. */
export async function GET(req: Request) {
  if (!accountsEnabled) return off();
  const user = await currentUser(req);
  if (!user) return json({ message: "Sign in to see your orders." }, 401);
  const db = await getDb();
  const [orders, repairs] = await Promise.all([
    db.select().from(order).where(eq(order.userId, user.id)).orderBy(desc(order.placedAt)).limit(50),
    db.select().from(repairBooking).where(eq(repairBooking.userId, user.id)).orderBy(desc(repairBooking.bookedAt)).limit(50),
  ]);
  return json({ orders, repairs });
}
