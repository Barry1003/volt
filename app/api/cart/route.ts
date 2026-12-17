import { accountsEnabled, getDb } from "@/db";
import { currentUser, json, off } from "@/lib/session-server";

/** Fetch the signed-in user's server-side cart. */
export async function GET(req: Request) {
  if (!accountsEnabled) return off();
  const user = await currentUser(req);
  if (!user) return json({ items: [] });
  const db = await getDb();
  const cart = await db.cart.findUnique({ where: { userId: user.id }, select: { items: true, updatedAt: true } });
  return json({ items: cart?.items ?? [], updatedAt: cart?.updatedAt ?? null });
}

/** Replace the signed-in user's server-side cart (full sync from client). */
export async function PUT(req: Request) {
  if (!accountsEnabled) return off();
  const user = await currentUser(req);
  if (!user) return json({ message: "Sign in to sync your cart." }, 401);
  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.items)) return json({ message: "Invalid cart data." }, 400);
  const items = body.items.slice(0, 50);
  const db = await getDb();
  await db.cart.upsert({
    where: { userId: user.id },
    create: { userId: user.id, items },
    update: { items },
  });
  return json({ ok: true });
}
