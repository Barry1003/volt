"use server";

import { refresh } from "next/cache";
import { getDb } from "@/db";
import type { Fees } from "@/lib/cart-math";
import { checkFees, type FeeErrors } from "@/lib/settings";
import { checkContact, type ContactDraft, type ContactErrors } from "@/lib/store";
import { shopProducts } from "@/lib/catalogue";
import { MAX_SHOP_HERO_ITEMS } from "@/lib/shop-hero";
import { requireStaff } from "@/lib/staff";
import { isEmail, isNigerianPhone, localPhone, toE164 } from "@/lib/validate";
import type { ActionResult } from "./actions";

/** Saves delivery fees. The shop picks them up on the next visit; a checkout already open is told when it places the order. */
export async function saveFees(f: Fees): Promise<{ ok: true } | { ok: false; errors: FeeErrors }> {
  const staff = await requireStaff();
  const errors = checkFees(f);
  if (Object.keys(errors).length) return { ok: false, errors };
  const data = { standardFee: f.standard, expressFee: f.express, freeDeliveryFrom: f.freeFrom, byUserId: staff.id };
  const db = await getDb();
  await db.storeSettings.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data });
  refresh();
  return { ok: true };
}

/** Saves how customers reach the store: shown in the footer, and used by the WhatsApp help links. */
export async function saveContact(d: ContactDraft): Promise<{ ok: true } | { ok: false; errors: ContactErrors }> {
  const staff = await requireStaff();
  const { contact, errors } = checkContact(d);
  if (Object.keys(errors).length) return { ok: false, errors };
  const db = await getDb();
  const data = { ...contact, byUserId: staff.id };
  await db.storeSettings.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data });
  refresh();
  return { ok: true };
}

/** The ordered list shown in the shop carousel. Only products currently on sale can be featured. */
export async function saveShopHero(slugs: string[]): Promise<{ ok: true } | { ok: false; error: string }> {
  const staff = await requireStaff();
  if (!Array.isArray(slugs) || slugs.length < 1 || slugs.length > MAX_SHOP_HERO_ITEMS || slugs.some((s) => typeof s !== "string") || new Set(slugs).size !== slugs.length)
    return { ok: false, error: `Choose 1 to ${MAX_SHOP_HERO_ITEMS} different products.` };
  const available = new Set((await shopProducts()).map((product) => product.slug));
  if (slugs.some((slug) => !available.has(slug)))
    return { ok: false, error: "One of these products is no longer on sale. Refresh and choose another." };
  const db = await getDb();
  await db.storeSettings.upsert({ where: { id: 1 }, create: { id: 1, shopHeroSlugs: slugs, byUserId: staff.id }, update: { shopHeroSlugs: slugs, byUserId: staff.id } });
  refresh();
  return { ok: true };
}

/**
 * Gives an existing account console access, found by the phone number or Google email they sign in with.
 * They need to have signed in once, so the number or email is proven theirs.
 */
export async function addStaff(input: string): Promise<ActionResult> {
  await requireStaff();
  const raw = input.trim();
  const byEmail = raw.includes("@");
  if (byEmail ? !isEmail(raw) : !isNigerianPhone(raw))
    return { ok: false, error: "Enter an 11-digit phone number, like 0803 412 5590, or the email of their Google account." };
  const shown = byEmail ? raw.toLowerCase() : localPhone(toE164(raw));
  const db = await getDb();
  const user = await db.user.findFirst({
    where: byEmail ? { email: { equals: raw, mode: "insensitive" } } : { phoneNumber: toE164(raw) },
    select: { id: true, role: true },
  });
  if (!user) return { ok: false, error: `No one has signed in with ${shown} yet. Ask them to sign in on volt once, then add them here.` };
  if (user.role === "staff") return { ok: false, error: `${shown} is already on the team.` };
  await db.user.update({ where: { id: user.id }, data: { role: "staff" } });
  refresh();
  return { ok: true };
}

/** Takes console access away at once (their next page load). Nobody can remove themselves, so the team is never empty. */
export async function removeStaff(userId: string): Promise<ActionResult> {
  const staff = await requireStaff();
  if (userId === staff.id) return { ok: false, error: "You can't remove yourself. Ask someone else on the team." };
  const db = await getDb();
  const done = await db.user.updateMany({ where: { id: userId, role: "staff" }, data: { role: "customer" } });
  if (!done.count) return { ok: false, error: "They're no longer on the team." };
  refresh();
  return { ok: true };
}
