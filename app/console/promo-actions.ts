"use server";

import { refresh } from "next/cache";
import { getDb } from "@/db";
import { checkPromoDraft, normalizeCode, type PromoDraft } from "@/lib/promo";
import { requireStaff } from "@/lib/staff";
import type { ActionResult } from "./actions";

/** The end of a Lagos calendar day (Lagos is UTC+1 all year). */
const endOfLagosDay = (day: string) => new Date(`${day}T23:59:59.999+01:00`);

/** Creates a promo code. It works from now until it is switched off, used up, or its end date passes. */
export async function createPromo(raw: PromoDraft): Promise<{ ok: true } | { ok: false; errors: Partial<Record<keyof PromoDraft, string>> }> {
  const staff = await requireStaff();
  const d: PromoDraft = { ...raw, code: normalizeCode(raw.code), value: raw.kind === "delivery" ? 0 : raw.value, maxOff: raw.kind === "percent" ? raw.maxOff : null };
  const errors = checkPromoDraft(d);
  if (d.endsOn && !errors.endsOn && endOfLagosDay(d.endsOn) < new Date()) errors.endsOn = "Pick today or a later date.";
  if (Object.keys(errors).length) return { ok: false, errors };
  const db = await getDb();
  const made = await db.promoCode.createMany({
    data: [
      {
        code: d.code,
        kind: d.kind,
        value: d.value,
        maxOff: d.maxOff,
        minSubtotal: d.minSubtotal,
        maxUses: d.maxUses,
        endsAt: d.endsOn ? endOfLagosDay(d.endsOn) : null,
        byUserId: staff.id,
      },
    ],
    skipDuplicates: true,
  });
  if (!made.count) return { ok: false, errors: { code: "That code already exists. Pick another." } };
  refresh();
  return { ok: true };
}

/** Switches a code on or off. Off, customers are told it isn't running; orders already placed keep their discount. */
export async function setPromoActive(code: string, active: boolean): Promise<ActionResult> {
  await requireStaff();
  const db = await getDb();
  const done = await db.promoCode.updateMany({ where: { code }, data: { active } });
  if (!done.count) return { ok: false, error: "That code isn't in the system." };
  refresh();
  return { ok: true };
}
