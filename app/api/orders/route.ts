import { after } from "next/server";
import { z } from "zod";
import { accountsEnabled, getDb } from "@/db";
import { deliveryFee, MAX_QTY, totals } from "@/lib/cart-math";
import { getCatalogue } from "@/lib/catalogue";
import { getStoreInfo } from "@/lib/store-server";
import { payMethods } from "@/lib/shop-settings";
import { currentUser, json, off } from "@/lib/session-server";
import { rateLimit } from "@/lib/rate-limit";
import { redeemPromo } from "@/lib/promo-server";
import { reserveUnits } from "@/lib/stock";
import { sendEmail } from "@/lib/email";
import { orderConfirmationEmail } from "@/lib/email-templates";
import { isEmail, isNigerianPhone } from "@/lib/validate";
import { notifyOrder } from "@/lib/notify";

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
  promoCode: z.string().max(20).nullish(),
  discount: z.number().int().min(0).default(0),
  total: z.number().int(),
});

class PromoRefused extends Error {}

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
  const blocked = rateLimit(req, 10);
  if (blocked) return blocked;
  const parsed = Order.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ message: "That order doesn't look right.", issues: parsed.error.issues.map((i) => i.path.join(".")) }, 400);
  const o = parsed.data;
  const sold = new Set((await getCatalogue()).map((p) => p.slug));
  if (o.items.some((i) => !sold.has(i.slug))) return json({ message: "An item in the order isn't sold here." }, 400);
  // Prices per grade and storage are only checked once payments are real (Phase 4); the sums are checked now.
  const { subtotal, itemsTotal } = totals(o.items);
  const store = await getStoreInfo();
  const { fees } = store;
  const delivery = deliveryFee(subtotal, o.speed, fees);
  // Staff changed the fees while this customer was checking out: send the new ones so the checkout can show them.
  if (delivery !== o.delivery) return json({ message: "The delivery fee has changed.", fees }, 409);
  // The owner switched off this delivery option or way to pay while the checkout was open: send the new settings.
  const changed =
    o.speed === "express" && !store.delivery.express
      ? "Express delivery isn't available right now. Pick another delivery option."
      : o.speed === "pickup" && !store.pickup
        ? "Pickup from the store isn't available right now. Pick a delivery option."
        : !payMethods(store.payments, o.total).includes(o.method)
          ? "That way to pay isn't available for this order. Pick another one."
          : null;
  if (changed) return json({ message: changed, changed, store }, 409);
  if (subtotal !== o.subtotal || subtotal + delivery - o.discount !== o.total) return json({ message: "The order total doesn't add up." }, 400);
  if (o.discount > 0 && !o.promoCode) return json({ message: "A discount needs a promo code." }, 400);

  const user = await currentUser(req);
  const db = await getDb();
  let isNew = false;
  try {
    await db.$transaction(async (tx) => {
      const added = await tx.order.createMany({ data: [{ ...o, userId: user?.id ?? null }], skipDuplicates: true });
      if (!added.count) return; // sent twice: the first one already holds the units and the code
      isNew = true;
      if (o.promoCode) {
        const problem = await redeemPromo(tx, o.promoCode, { itemsTotal, subtotal, delivery }, o.discount);
        if (problem) throw new PromoRefused(problem);
      }
      const short = await reserveUnits(tx, o.id, o.items);
      if (short.length) throw new SoldOut(short.map((i) => ({ id: i.id, name: i.name, grade: i.grade, variant: i.variant })));
    });
  } catch (e) {
    if (e instanceof SoldOut) return json({ message: "Some items just sold out.", soldOut: e.lines }, 409);
    if (e instanceof PromoRefused) return json({ message: e.message, promo: e.message }, 409);
    throw e;
  }
  // Fire-and-forget confirmation email — don't block the response.
  const emailData = {
    orderId: o.id,
    name: o.name,
    items: o.items.map((i) => ({ name: i.name, grade: i.grade, variant: i.variant, price: i.price, qty: i.qty })),
    subtotal, delivery, discount: o.discount, total: o.total,
    speed: o.speed, area: o.area,
  };
  const { subject, html } = orderConfirmationEmail(emailData);
  sendEmail({ to: o.email, subject, html }).catch((err) => console.error("[email] order confirmation failed:", err));
  // WhatsApp "order placed", after the response so checkout doesn't wait for Meta.
  if (isNew) after(() => notifyOrder(o.id, { kind: "placed" }));

  return json({ id: o.id }, 201);
}
