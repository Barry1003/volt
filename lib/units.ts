import { getProduct, grades, gradesFor, storagesFor, type Product } from "./data";

/** A physical device's life: checked in the lab, then on sale, held for an order, and sold. */
export const UNIT_STATUSES = ["in_lab", "listed", "reserved", "sold"] as const;
export type UnitStatus = (typeof UNIT_STATUSES)[number];

const UNIT_LABEL: Record<UnitStatus, string> = { in_lab: "In the lab", listed: "On sale", reserved: "Reserved", sold: "Sold" };
export const unitLabel = (s: string) => UNIT_LABEL[s as UnitStatus] ?? s;

export type GradeId = (typeof grades)[number]["id"];
export const GRADE_IDS = grades.map((g) => g.id) as GradeId[];
export const gradeLabel = (id: string) => grades.find((g) => g.id === id)?.label ?? id;
/** A cart line stores the grade's label ("Brand new"); units store its id ("new"). */
export const gradeIdFromLabel = (label: string) => grades.find((g) => g.label === label)?.id;

/** The battery health a grade promises on the product page: Excellent 90%+, Good 85%+. Brand new is sealed. */
export const MIN_BATTERY: Record<GradeId, number> = { new: 100, excellent: 90, good: 85 };

/** A 15-digit IMEI with a valid check digit (Luhn). Spaces and dashes are ignored. */
export function isImei(raw: string) {
  const d = raw.replace(/[\s-]/g, "");
  if (!/^\d{15}$/.test(d)) return false;
  let sum = 0;
  for (let i = 0; i < 15; i++) {
    let n = +d[i];
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return sum % 10 === 0;
}

/** Laptop serial numbers: 6 to 20 letters and digits. */
export const isSerial = (raw: string) => /^[A-Z0-9]{6,20}$/.test(raw.replace(/[\s-]/g, "").toUpperCase());

export const cleanSerial = (raw: string) => raw.replace(/[\s-]/g, "").toUpperCase();

/** The colour and storage of a cart line, from its "Blue Titanium · 256GB" variant text. */
export function parseVariant(variant: string) {
  const at = variant.lastIndexOf(" · ");
  return at < 0 ? { color: variant, storage: "" } : { color: variant.slice(0, at), storage: variant.slice(at + 3) };
}

export type UnitDraft = { slug: string; serial: string; color: string; storage: string; grade: string; cost?: number | null };

/** What is wrong with a new unit, field by field, or nothing. Used by the console form and its server action. */
export function checkUnitDraft(u: UnitDraft, p: Product | undefined = getProduct(u.slug)): Partial<Record<keyof UnitDraft, string>> {
  if (!p) return { slug: "Pick the product this device is." };
  const e: Partial<Record<keyof UnitDraft, string>> = {};
  if (p.kind === "phone" ? !isImei(u.serial) : !isSerial(u.serial))
    e.serial = p.kind === "phone" ? "Enter the 15-digit IMEI from Settings or *#06#." : "Enter the serial number, 6 to 20 letters and digits.";
  if (!p.colors.some((c) => c.name === u.color)) e.color = "Pick a colour.";
  if (!storagesFor(p).some((s) => s.id === u.storage)) e.storage = "Pick a storage size.";
  if (!gradesFor(p.condition).some((g) => g.id === u.grade)) e.grade = "Pick a grade this listing is sold in.";
  if (u.cost != null && (!Number.isInteger(u.cost) || u.cost < 0 || u.cost > 50_000_000)) e.cost = "Enter what we paid in naira, or leave it empty.";
  return e;
}

/** Whether a unit with this battery reading can be listed in this grade. */
export function batteryFits(grade: string, battery: number | null | undefined) {
  if (grade === "new") return true;
  return battery != null && battery >= (MIN_BATTERY[grade as GradeId] ?? 101) && battery <= 100;
}

export type StockKey = { color: string; storage: string; grade: string };
/** Units on sale, counted by colour, storage and grade, for one product. */
export type Stock = { counts: Record<string, number>; battery: Record<string, [number, number]>; checkedAt: string | null };
export const stockKey = (k: StockKey) => `${k.grade}|${k.storage}|${k.color}`;

/** How many are on sale for a product page selection. */
export const inStock = (stock: Stock, k: StockKey) => stock.counts[stockKey(k)] ?? 0;

/** The grades and colours a product could be listed in (for forms). */
export const unitOptions = (p: Product) => ({ colors: p.colors.map((c) => c.name), storages: storagesFor(p).map((s) => s.id), grades: gradesFor(p.condition).map((g) => g.id) });
