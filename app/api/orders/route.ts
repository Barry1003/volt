import { z } from "zod";
import { accountsEnabled, getDb } from "@/db";
import { order } from "@/db/schema";
import { deliveryFee, MAX_QTY, totals } from "@/lib/cart-math";
import { getProduct } from "@/lib/data";
import { currentUser, json, off } from "@/lib/session-server";
import { reserveUnits } from "@/lib/stock";
import { isEmail, isNigerianPhone } from "@/lib/validate";

const Item = z.object({
  id: z.string().max(80),
  slug: z.string().max(80),
  name: z.string().max(120),
  brand: z.string().max(60),
  kind: z.enum(["phone", "laptop"]),
  variant: z.string().max(120),
  grade: z.string().max(40),
  price: z.number().int().positive(),
  qty: z.number().int().min(1).max(MAX_QTY),
  image: z.string().max(200),
  care: z.boolean(),
});

const Order = z.object({
  id: z.string().regex(/^VLT-[2-9A-HJ-NP-Z]{4,10}$/),
  name: z.string().trim().min(1).max(120),
  email: z.string().refine(isEmail),
  phone: z.string().refine(isNigerianPhone),
  area: z.string().trim().min(1).max(200),
  street: z.string().max(300).optional(),
  state: z.string().max(60).optional(),
  speed: z.enum(["standard", "express", "pickup"]),
  method: z.enum(["card", "transfer", "cod"]),
  items: z.array(Item).min(1).max(20),
  subtotal: z.number().int(),
  delivery: z.number().int(),
  total: z.number().int(),
});

class SoldOut extends Error {
  constructor(public lines: { id: string; name: string; grade: string; variant: string }[]) {
    super("sold out");
  }
}

/**
 * Records an order (and links it to the signed-in customer, if any) and holds a unit for each item.
 * Totals are re-worked here, never taken on trust. 409 with `soldOut` when a line can't be filled: nothing is saved.
 */
export async function POST(req: Request) {
  if (!accountsEnabled) return off();
  const parsed = Order.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ message: "That order doesn't look right.", issues: parsed.error.issues.map((i) => i.path.join(".")) }, 400);
  const o = parsed.data;
  if (o.items.some((i) => !getProduct(i.slug))) return json({ message: "An item in the order isn't sold here." }, 400);
  // Prices per grade and storage are only checked once payments are real (Phase 4); the sums are checked now.
  const { subtotal } = totals(o.items);
  const delivery = deliveryFee(subtotal, o.speed);
  if (subtotal !== o.subtotal || delivery !== o.delivery || subtotal + delivery !== o.total) return json({ message: "The order total doesn't add up." }, 400);

  const user = await currentUser(req);
  const db = await getDb();
  try {
    await db.transaction(async (tx) => {
      const added = await tx
        .insert(order)
        .values({ ...o, userId: user?.id ?? null })
        .onConflictDoNothing()
        .returning({ id: order.id });
      if (!added.length) return; // sent twice: the first one already holds the units
      const short = await reserveUnits(tx, o.id, o.items);
      if (short.length) throw new SoldOut(short.map((i) => ({ id: i.id, name: i.name, grade: i.grade, variant: i.variant })));
    });
  } catch (e) {
    if (e instanceof SoldOut) return json({ message: "Some items just sold out.", soldOut: e.lines }, 409);
    throw e;
  }
  return json({ id: o.id }, 201);
}
