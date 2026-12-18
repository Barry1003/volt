import { repairProblems } from "./data";

/** When the store is open. Hours are 0 to 23; days are 0 (Sunday) to 6 (Saturday). */
export type Hours = { opensAt: number; closesAt: number; closedDays: number[] };
/** When orders leave: standard orders placed by `cutoff` go out the next morning at `dispatch`; express only before `expressCutoff`. */
export type DeliveryTimes = { cutoff: number; expressCutoff: number; dispatch: number; express: boolean };
/** Which ways to pay checkout offers. Pay on delivery is hidden above `codMax` naira (null: no limit). */
export type Payments = { card: boolean; transfer: boolean; cod: boolean; codMax: number | null };
/** Months of warranty for brand new and for used devices. */
export type Warranty = { newMonths: number; usedMonths: number };
/** One fault on the repairs price list. Price 0 means it's priced after a look. */
export type RepairItem = { id: string; label: string; price: number; hours: number; note: string; hidden: boolean };

export const DEFAULT_HOURS: Hours = { opensAt: 9, closesAt: 19, closedDays: [] };
export const DEFAULT_TIMES: DeliveryTimes = { cutoff: 18, expressCutoff: 12, dispatch: 9, express: true };
export const DEFAULT_PAYMENTS: Payments = { card: true, transfer: true, cod: true, codMax: null };
export const DEFAULT_WARRANTY: Warranty = { newMonths: 12, usedMonths: 6 };
export const DEFAULT_LOW_STOCK = 2;
export const DEFAULT_REPAIRS: RepairItem[] = repairProblems.map((p) => ({
  id: p.id,
  label: p.label,
  price: p.price,
  hours: p.hours,
  note: "note" in p ? p.note : "",
  hidden: false,
}));

export const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
export const DAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

/** 9 → "9am", 12 → "12 noon", 0 → "midnight", 19 → "7pm". */
export function hourLabel(h: number) {
  if (h === 0 || h === 24) return "midnight";
  if (h === 12) return "12 noon";
  return h < 12 ? `${h}am` : `${h - 12}pm`;
}

/** "open 9am–7pm" or "open 9am–7pm, closed Sun". */
export function hoursLabel(h: Hours) {
  const closed = [...h.closedDays].sort((a, b) => a - b).map((d) => DAYS[d]);
  const open = `open ${hourLabel(h.opensAt).replace(" noon", "pm")}–${hourLabel(h.closesAt).replace(" noon", "pm")}`;
  if (closed.length === 7) return "closed for now";
  return closed.length ? `${open}, closed ${closed.join(" and ")}` : open;
}

/** 12 → "1-year warranty", 6 → "6-month warranty", 18 → "18-month warranty", 0 → "No warranty". */
export function warrantyText(months: number) {
  if (months <= 0) return "No warranty";
  if (months % 12 === 0) return `${months / 12}-year warranty`;
  return `${months}-month warranty`;
}

/** Warranty that comes with a grade label in the cart. */
export const warrantyFor = (gradeLabel: string, w: Warranty = DEFAULT_WARRANTY) => warrantyText(gradeLabel === "Brand new" ? w.newMonths : w.usedMonths);

/** The ways to pay that a cart of this total can use. */
export function payMethods(p: Payments, total: number) {
  return (["card", "transfer", "cod"] as const).filter((m) => p[m] && (m !== "cod" || p.codMax == null || total <= p.codMax));
}

type Errors<T> = Partial<Record<keyof T | "form", string>>;
const hour = (v: unknown) => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 23;

export type StoreDraft = { address: string; hours: Hours; pickup: boolean };
export function checkStore(d: StoreDraft): Errors<StoreDraft & Hours> {
  const e: Errors<StoreDraft & Hours> = {};
  if (d.address.trim().length < 5) e.address = "Enter the store's address, like 21 Ikorodu Road, Lagos.";
  if (!hour(d.hours.opensAt) || !hour(d.hours.closesAt)) e.opensAt = "Pick an opening and a closing time.";
  else if (d.hours.closesAt <= d.hours.opensAt) e.closesAt = "Closing time must be after opening time.";
  if (!Array.isArray(d.hours.closedDays) || d.hours.closedDays.some((x) => !Number.isInteger(x) || x < 0 || x > 6)) e.form = "Those days don't look right.";
  else if (new Set(d.hours.closedDays).size === 7) e.form = "Leave at least one day open.";
  return e;
}

export function checkTimes(t: DeliveryTimes): Errors<DeliveryTimes> {
  const e: Errors<DeliveryTimes> = {};
  if (!hour(t.cutoff)) e.cutoff = "Pick a time.";
  if (!hour(t.expressCutoff)) e.expressCutoff = "Pick a time.";
  if (!hour(t.dispatch)) e.dispatch = "Pick a time.";
  return e;
}

export function checkPayments(p: Payments): Errors<Payments> {
  const e: Errors<Payments> = {};
  if (!p.card && !p.transfer && !p.cod) e.form = "Keep at least one way to pay switched on, or no one can check out.";
  if (p.codMax != null && (!Number.isInteger(p.codMax) || p.codMax < 1_000 || p.codMax > 50_000_000))
    e.codMax = "Enter whole naira from ₦1,000 to ₦50,000,000, or leave it empty for no limit.";
  return e;
}

export function checkWarranty(w: Warranty, lowStock: number): Partial<Record<"newMonths" | "usedMonths" | "lowStock", string>> {
  const e: Partial<Record<"newMonths" | "usedMonths" | "lowStock", string>> = {};
  const months = (v: number) => Number.isInteger(v) && v >= 0 && v <= 60;
  if (!months(w.newMonths)) e.newMonths = "Enter whole months from 0 to 60.";
  if (!months(w.usedMonths)) e.usedMonths = "Enter whole months from 0 to 60.";
  if (!Number.isInteger(lowStock) || lowStock < 0 || lowStock > 50) e.lowStock = "Enter a number from 0 to 50.";
  return e;
}

/** Errors keyed by row index and field, plus one for the whole list. */
export type RepairErrors = { form?: string; rows?: Record<number, Partial<Record<"label" | "price" | "hours", string>>> };
export function checkRepairs(list: RepairItem[]): RepairErrors {
  const rows: NonNullable<RepairErrors["rows"]> = {};
  list.forEach((r, i) => {
    const e: Partial<Record<"label" | "price" | "hours", string>> = {};
    if (!r.label.trim()) e.label = "Name the fault.";
    else if (r.label.trim().length > 60) e.label = "Keep it under 60 letters.";
    if (!Number.isInteger(r.price) || r.price < 0 || r.price > 5_000_000) e.price = "Whole naira, up to ₦5,000,000. 0 means priced after a look.";
    if (!Number.isInteger(r.hours) || r.hours < 0 || r.hours > 240) e.hours = "Whole hours from 0 to 240.";
    if (Object.keys(e).length) rows[i] = e;
  });
  const out: RepairErrors = {};
  if (Object.keys(rows).length) out.rows = rows;
  if (!list.some((r) => !r.hidden)) out.form = "Keep at least one repair on the list.";
  if (list.length > 40) out.form = "That's too many repairs for one list. Keep it to 40.";
  return out;
}

/** A short id for a new repair, from its name. */
export const repairId = (label: string, taken: string[]) => {
  const base = label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "repair";
  let id = base;
  for (let n = 2; taken.includes(id); n++) id = `${base}-${n}`;
  return id;
};
