"use server";

import { and, eq, inArray } from "drizzle-orm";
import { refresh } from "next/cache";
import { getDb } from "@/db";
import { listing, order, unit } from "@/db/schema";
import type { CartItem } from "@/lib/cart-math";
import { getProduct } from "@/lib/data";
import { makeId } from "@/lib/ids";
import { labItemIds, labProgress } from "@/lib/lab";
import { requireStaff } from "@/lib/staff";
import { batteryFits, checkUnitDraft, cleanSerial, gradeIdFromLabel, gradeLabel, MIN_BATTERY, parseVariant, type GradeId, type UnitDraft } from "@/lib/units";
import type { ActionResult } from "./actions";

/** Adds a device to the lab. It can't be sold until its lab check is done and it is listed. */
export async function addUnit(draft: UnitDraft): Promise<{ ok: true; id: string } | { ok: false; errors: Partial<Record<keyof UnitDraft, string>> }> {
  await requireStaff();
  const d = { ...draft, serial: cleanSerial(draft.serial), cost: draft.cost ?? null };
  const errors = checkUnitDraft(d);
  if (Object.keys(errors).length) return { ok: false, errors };
  const db = await getDb();
  const id = makeId("U", 7);
  const added = await db
    .insert(unit)
    .values({ id, slug: d.slug, serial: d.serial, color: d.color, storage: d.storage, grade: d.grade, cost: d.cost })
    .onConflictDoNothing()
    .returning({ id: unit.id });
  if (!added.length) return { ok: false, errors: { serial: "A unit with this number is already in the system." } };
  refresh();
  return { ok: true, id };
}

export type LabInput = { checks: Record<string, boolean>; battery: number | null; grade: string; notes: string };

/** Saves lab progress on a unit that is in the lab. */
export async function saveLab(id: string, input: LabInput): Promise<ActionResult> {
  await requireStaff();
  const db = await getDb();
  const [u] = await db.select().from(unit).where(eq(unit.id, id)).limit(1);
  if (!u) return { ok: false, error: "That unit isn't in the system." };
  if (u.status !== "in_lab") return { ok: false, error: "Only units in the lab can be changed. Send it back to the lab first." };
  const p = getProduct(u.slug)!;
  const bad = checkLab(p.condition, input);
  if (bad) return { ok: false, error: bad };
  const allowed = new Set(labItemIds(p.kind));
  const checks = Object.fromEntries(Object.entries(input.checks).filter(([k, v]) => allowed.has(k) && v === true));
  await db
    .update(unit)
    .set({ checks, battery: input.battery, grade: input.grade, notes: input.notes.trim().slice(0, 500) || null })
    .where(and(eq(unit.id, id), eq(unit.status, "in_lab")));
  refresh();
  return { ok: true };
}

function checkLab(condition: string, input: LabInput) {
  if (input.battery != null && (!Number.isInteger(input.battery) || input.battery < 1 || input.battery > 100)) return "Battery health is a whole number from 1 to 100.";
  if (condition === "NEW" ? input.grade !== "new" : !["excellent", "good"].includes(input.grade)) return "Pick a grade this listing is sold in.";
  return null;
}

/** Puts a unit on sale. Every lab point must be done and the battery must meet its grade. */
export async function listUnit(id: string, input: LabInput): Promise<ActionResult> {
  const staff = await requireStaff();
  const saved = await saveLab(id, input);
  if (!saved.ok) return saved;
  const db = await getDb();
  const [u] = await db.select().from(unit).where(eq(unit.id, id)).limit(1);
  const p = getProduct(u.slug)!;
  const progress = labProgress(p.kind, u.checks);
  if (!progress.complete) return { ok: false, error: `${progress.total - progress.done} lab points are still open.` };
  if (u.grade !== "new" && u.battery == null) return { ok: false, error: "Enter the battery health before listing." };
  if (!batteryFits(u.grade, u.battery))
    return { ok: false, error: `${gradeLabel(u.grade)} needs ${MIN_BATTERY[u.grade as GradeId]}% battery or more. Pick a lower grade or fit a new battery.` };
  const done = await db
    .update(unit)
    .set({ status: "listed", checkedAt: new Date(), checkedByUserId: staff.id })
    .where(and(eq(unit.id, id), eq(unit.status, "in_lab")))
    .returning({ id: unit.id });
  if (!done.length) return { ok: false, error: "Someone else moved this unit. Refresh to see where it is now." };
  refresh();
  return { ok: true };
}

/** Takes a unit off sale and back to the lab (a fault found, or to re-grade it). */
export async function backToLab(id: string): Promise<ActionResult> {
  await requireStaff();
  const db = await getDb();
  const done = await db
    .update(unit)
    .set({ status: "in_lab", checkedAt: null, checkedByUserId: null })
    .where(and(eq(unit.id, id), eq(unit.status, "listed")))
    .returning({ id: unit.id });
  if (!done.length) return { ok: false, error: "Only units on sale can go back to the lab. A reserved unit must be released from its order first." };
  refresh();
  return { ok: true };
}

/** Puts a listing on sale or takes it off. Off sale, it leaves the shop and can't be bought. */
export async function setPublished(slug: string, published: boolean): Promise<ActionResult> {
  const staff = await requireStaff();
  if (!getProduct(slug)) return { ok: false, error: "That product isn't in the catalogue." };
  const db = await getDb();
  await db
    .insert(listing)
    .values({ slug, published, byUserId: staff.id, updatedAt: new Date() })
    .onConflictDoUpdate({ target: listing.slug, set: { published, byUserId: staff.id, updatedAt: new Date() } });
  refresh();
  return { ok: true };
}

const OPEN_FOR_UNITS = ["placed", "lab_check"];

/** Holds a unit on sale for an order line that still needs one. */
export async function assignUnit(orderId: string, unitId: string): Promise<ActionResult> {
  await requireStaff();
  const db = await getDb();
  const [o] = await db.select().from(order).where(eq(order.id, orderId)).limit(1);
  if (!o || !OPEN_FOR_UNITS.includes(o.status)) return { ok: false, error: "Units can only change while the order is new or in the lab check." };
  const [u] = await db.select().from(unit).where(eq(unit.id, unitId)).limit(1);
  if (!u || u.status !== "listed") return { ok: false, error: "That unit isn't on sale any more. Refresh and pick another." };
  const items = o.items as CartItem[];
  const line = items.find((i) => {
    const { color, storage } = parseVariant(i.variant);
    return i.slug === u.slug && gradeIdFromLabel(i.grade) === u.grade && color === u.color && storage === u.storage;
  });
  if (!line) return { ok: false, error: "That unit doesn't match anything in this order." };
  const held = await db.select({ id: unit.id }).from(unit).where(and(eq(unit.orderId, orderId), eq(unit.slug, u.slug), eq(unit.grade, u.grade), eq(unit.color, u.color), eq(unit.storage, u.storage)));
  if (held.length >= line.qty) return { ok: false, error: "This line already has its units." };
  const done = await db
    .update(unit)
    .set({ status: "reserved", orderId })
    .where(and(eq(unit.id, unitId), eq(unit.status, "listed")))
    .returning({ id: unit.id });
  if (!done.length) return { ok: false, error: "That unit was just taken. Pick another." };
  refresh();
  return { ok: true };
}

/** Lets go of a unit held for an order, putting it back on sale (to swap it for another). */
export async function releaseUnit(orderId: string, unitId: string): Promise<ActionResult> {
  await requireStaff();
  const db = await getDb();
  const [o] = await db.select({ status: order.status }).from(order).where(eq(order.id, orderId)).limit(1);
  if (!o || !OPEN_FOR_UNITS.includes(o.status)) return { ok: false, error: "Units can only change while the order is new or in the lab check." };
  await db
    .update(unit)
    .set({ status: "listed", orderId: null })
    .where(and(eq(unit.id, unitId), eq(unit.orderId, orderId), inArray(unit.status, ["reserved"])));
  refresh();
  return { ok: true };
}
