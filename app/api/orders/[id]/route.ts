import { accountsEnabled, getDb } from "@/db";
import { currentUser, json, off } from "@/lib/session-server";

/** One of the signed-in customer's orders, so its receipt and tracking open on any device. */
export async function GET(req: Request, ctx: RouteContext<"/api/orders/[id]">) {
  if (!accountsEnabled) return off();
  const user = await currentUser(req);
  if (!user) return json({ message: "Sign in to see this order." }, 401);
  const { id } = await ctx.params;
  const db = await getDb();
  const row = await db.order.findFirst({ where: { id, userId: user.id } });
  return row ? json({ ...row, placedAt: row.placedAt.toISOString() }) : json({ message: "Not found" }, 404);
}
