"use server";

import { refresh } from "next/cache";
import { getDb, type Prisma } from "@/db";
import { headers } from "next/headers";
import type { Fees } from "@/lib/cart-math";
import { checkFees, type FeeErrors } from "@/lib/settings";
import { getAuth } from "@/lib/auth-server";
import {
  checkPayments,
  checkRepairs,
  checkStore,
  checkTimes,
  checkWarranty,
  repairId,
  type DeliveryTimes,
  type Payments,
  type RepairErrors,
  type RepairItem,
  type StoreDraft,
  type Warranty,
} from "@/lib/shop-settings";
import { checkContact, type ContactDraft, type ContactErrors } from "@/lib/store";
import { checkNotify, type NotifyDraft } from "@/lib/complaints";
import { checkHeroSelections, type HeroErrors } from "@/lib/hero-config";
import { shopProducts } from "@/lib/catalogue";
import { MAX_SHOP_HERO_ITEMS } from "@/lib/shop-hero";
import { requireStaff } from "@/lib/staff";
import { isEmail, isNigerianPhone, localPhone, toE164 } from "@/lib/validate";
import type { ActionResult } from "./actions";

type Saved<E> = { ok: true } | { ok: false; errors: E };
const has = (e: object) => Object.keys(e).length > 0;

async function save(staffId: string, data: Omit<Prisma.StoreSettingsUncheckedCreateInput, "id" | "byUserId">) {
  const db = await getDb();
  const row = { ...data, byUserId: staffId };
  await db.storeSettings.upsert({ where: { id: 1 }, create: { id: 1, ...row }, update: row });
  refresh();
}

/** Address, opening hours and whether customers can pick up from the store. */
export async function saveStore(d: StoreDraft): Promise<Saved<ReturnType<typeof checkStore>>> {
  const staff = await requireStaff();
  const errors = checkStore(d);
  if (has(errors)) return { ok: false, errors };
  await save(staff.id, {
    address: d.address.trim().slice(0, 200),
    opensAt: d.hours.opensAt,
    closesAt: d.hours.closesAt,
    closedDays: [...new Set(d.hours.closedDays)].sort(),
    pickup: d.pickup,
  });
  return { ok: true };
}

/** Delivery fees and times. The shop picks them up on the next visit; a checkout already open is told when it places the order. */
export async function saveDelivery(f: Fees, t: DeliveryTimes): Promise<Saved<FeeErrors & ReturnType<typeof checkTimes>>> {
  const staff = await requireStaff();
  const errors = { ...checkFees(f), ...checkTimes(t) };
  if (has(errors)) return { ok: false, errors };
  await save(staff.id, {
    standardFee: f.standard,
    expressFee: f.express,
    freeDeliveryFrom: f.freeFrom,
    orderCutoff: t.cutoff,
    expressCutoff: t.expressCutoff,
    dispatchHour: t.dispatch,
    expressOn: t.express,
  });
  return { ok: true };
}

/** Which ways to pay checkout offers. At least one stays on. */
export async function savePayments(p: Payments): Promise<Saved<ReturnType<typeof checkPayments>>> {
  const staff = await requireStaff();
  const errors = checkPayments(p);
  if (has(errors)) return { ok: false, errors };
  await save(staff.id, { payCard: p.card, payTransfer: p.transfer, payCod: p.cod, codMax: p.codMax });
  return { ok: true };
}

/** The repairs price list, as a whole. */
export async function saveRepairs(list: RepairItem[]): Promise<Saved<RepairErrors>> {
  const staff = await requireStaff();
  const errors = checkRepairs(list);
  if (has(errors)) return { ok: false, errors };
  const taken: string[] = [];
  const clean = list.map((r) => {
    const id = r.id && /^[a-z0-9-]{1,40}$/.test(r.id) && !taken.includes(r.id) ? r.id : repairId(r.label, taken);
    taken.push(id);
    return { id, label: r.label.trim(), price: r.price, hours: r.hours, note: r.note.trim().slice(0, 60), hidden: !!r.hidden };
  });
  await save(staff.id, { repairs: clean });
  return { ok: true };
}

/** Warranty per grade and when a product counts as low on stock. */
export async function saveProducts(w: Warranty, lowStock: number): Promise<Saved<ReturnType<typeof checkWarranty>>> {
  const staff = await requireStaff();
  const errors = checkWarranty(w, lowStock);
  if (has(errors)) return { ok: false, errors };
  await save(staff.id, { warrantyNew: w.newMonths, warrantyUsed: w.usedMonths, lowStock });
  return { ok: true };
}

/** How customers reach the store: shown in the footer, and used by the WhatsApp help links. The address is saved with the store's hours. */
export async function saveContact(d: ContactDraft): Promise<Saved<ContactErrors>> {
  const staff = await requireStaff();
  const { contact, errors } = checkContact({ ...d, address: "" });
  delete errors.address;
  if (has(errors)) return { ok: false, errors };
  const { address: _ignored, ...rest } = contact;
  void _ignored;
  await save(staff.id, rest);
  return { ok: true };
}

/** Which WhatsApp messages go out, and the owner's own number for new-complaint alerts. */
export async function saveNotify(d: NotifyDraft): Promise<Saved<ReturnType<typeof checkNotify>["errors"]>> {
  const staff = await requireStaff();
  const { errors, clean } = checkNotify(d);
  if (has(errors)) return { ok: false, errors };
  await save(staff.id, { notify: clean });
  return { ok: true };
}

/** Homepage slides, artwork and pointer positions. Staff choose only products currently on sale. */
export async function saveHeroSlides(input: unknown): Promise<Saved<HeroErrors>> {
  const staff = await requireStaff();
  const checked = checkHeroSelections(input, await shopProducts());
  if (!checked.selections) return { ok: false, errors: checked.errors };
  await save(staff.id, { heroSlides: checked.selections as unknown as Prisma.InputJsonValue });
  return { ok: true };
}

/** Ordered products at the top of the shop. Only products currently on sale can be featured. */
export async function saveShopHero(slugs: string[]): Promise<{ ok: true } | { ok: false; error: string }> {
  const staff = await requireStaff();
  if (!Array.isArray(slugs) || slugs.length < 1 || slugs.length > MAX_SHOP_HERO_ITEMS || slugs.some((s) => typeof s !== "string") || new Set(slugs).size !== slugs.length)
    return { ok: false, error: `Choose 1 to ${MAX_SHOP_HERO_ITEMS} different products.` };
  const available = new Set((await shopProducts()).map((product) => product.slug));
  if (slugs.some((slug) => !available.has(slug))) return { ok: false, error: "One of these products is no longer on sale. Refresh and choose another." };
  await save(staff.id, { shopHeroSlugs: slugs });
  return { ok: true };
}

/** Signs this account out everywhere except here: for a lost phone or a shared computer. */
export async function signOutOtherDevices(): Promise<ActionResult> {
  await requireStaff();
  await (await getAuth()).api.revokeOtherSessions({ headers: await headers() });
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
