import { naira } from "./data";

/** What a code gives: a percentage off the items, a naira amount off, or free delivery. */
export type PromoKind = "percent" | "amount" | "delivery";
export const PROMO_KINDS: PromoKind[] = ["percent", "amount", "delivery"];

/** The part of a code the cart needs to work out the discount. */
export type Promo = { code: string; kind: PromoKind; value: number; minSubtotal: number; maxOff: number | null };

/** Codes are stored and compared in capitals, without spaces. */
export const normalizeCode = (raw: string) => raw.replace(/\s+/g, "").toUpperCase();
export const isCodeShape = (code: string) => /^[A-Z0-9]{3,20}$/.test(code);

/** "10% off, up to ₦50,000", "₦5,000 off", "Free delivery" */
export function promoLabel(p: Pick<Promo, "kind" | "value" | "maxOff">) {
  if (p.kind === "delivery") return "Free delivery";
  if (p.kind === "amount") return `${naira(p.value)} off`;
  return `${p.value}% off${p.maxOff ? `, up to ${naira(p.maxOff)}` : ""}`;
}

/**
 * The discount in naira for a cart. Percent and amount codes come off the devices (not Volt Care);
 * a delivery code takes off the delivery fee, whatever the speed. Never more than what it comes off.
 * 0 when the cart is under the code's minimum spend.
 */
export function discountFor(p: Promo, a: { itemsTotal: number; subtotal: number; delivery: number }) {
  if (a.subtotal < p.minSubtotal) return 0;
  if (p.kind === "delivery") return a.delivery;
  if (p.kind === "amount") return Math.min(p.value, a.itemsTotal);
  const off = Math.floor((a.itemsTotal * p.value) / 100);
  return Math.min(off, p.maxOff ?? off, a.itemsTotal);
}

/** What still stops a code being used, in words for the customer, or null when it can be used. */
export function promoProblem(
  row: { active: boolean; startsAt: Date | null; endsAt: Date | null; uses: number; maxUses: number | null; minSubtotal: number },
  now: Date,
  subtotal?: number,
) {
  if (!row.active) return "That code isn’t running any more.";
  if (row.startsAt && now < row.startsAt) return "That code hasn’t started yet.";
  if (row.endsAt && now >= row.endsAt) return "That code has ended.";
  if (row.maxUses != null && row.uses >= row.maxUses) return "That code has been used up.";
  if (subtotal != null && subtotal < row.minSubtotal) return `That code needs a cart of ${naira(row.minSubtotal)} or more.`;
  return null;
}

export type PromoDraft = { code: string; kind: string; value: number; minSubtotal: number; maxOff: number | null; maxUses: number | null; endsOn: string | null };

/** What is wrong with a new code, field by field (console form and its server action). */
export function checkPromoDraft(d: PromoDraft): Partial<Record<keyof PromoDraft, string>> {
  const e: Partial<Record<keyof PromoDraft, string>> = {};
  if (!isCodeShape(d.code)) e.code = "Use 3 to 20 letters and digits, like VOLT10.";
  if (!PROMO_KINDS.includes(d.kind as PromoKind)) e.kind = "Pick what the code gives.";
  const whole = (n: number | null) => n == null || (Number.isInteger(n) && n >= 0);
  if (d.kind === "percent" && !(Number.isInteger(d.value) && d.value >= 1 && d.value <= 50)) e.value = "Enter a percentage from 1 to 50.";
  if (d.kind === "amount" && !(Number.isInteger(d.value) && d.value >= 500 && d.value <= 500_000)) e.value = "Enter an amount from ₦500 to ₦500,000.";
  if (!whole(d.minSubtotal) || d.minSubtotal > 20_000_000) e.minSubtotal = "Enter a naira amount, or 0 for no minimum.";
  if (!whole(d.maxOff) || d.maxOff === 0) e.maxOff = "Enter a naira amount, or leave it empty.";
  if (!whole(d.maxUses) || d.maxUses === 0) e.maxUses = "Enter how many times it can be used, or leave it empty.";
  if (d.endsOn && !/^\d{4}-\d{2}-\d{2}$/.test(d.endsOn)) e.endsOn = "Pick a date.";
  return e;
}
