import { details, GOOD_OFF, storagesFor, type Color, type Condition, type Kind, type Product, type Storage } from "./data";
import { isPhotoKey } from "./photo-rules";

/**
 * A product as the console form holds it, and the rules for saving one. Shared by the form (errors as you type)
 * and app/console/product-actions.ts (the same checks on the server).
 */

export type ProductDraft = {
  kind: Kind;
  brand: string;
  name: string;
  condition: Condition;
  /** naira, best grade, smallest storage */
  price: number | null;
  /** "was" price */
  old: number | null;
  /** naira for the Good grade, smallest storage (used and refurbished only) */
  goodPrice: number | null;
  storages: { id: string; delta: number | null }[];
  colors: Color[];
  specs: [string, string][];
  box: string[];
  /** storage keys, cover first */
  photos: string[];
};

export type DraftErrors = Partial<Record<"brand" | "name" | "price" | "old" | "goodPrice" | "storages" | "colors" | "specs" | "photos", string>>;

export const CONDITIONS: Condition[] = ["NEW", "UK USED", "REFURBISHED"];
export const MAX_PHOTOS = 12;
const MAX_PRICE = 50_000_000;

/** Which side each photo should show, in order: the viewer turns through them like this. */
export const ANGLES = ["Front", "Back", "Left side", "Right side", "Top", "Bottom", "Ports", "In the box"];

export const SPEC_KEYS: Record<Kind, string[]> = {
  phone: ["Display", "Chip", "Memory", "Cameras", "Battery", "Weight"],
  laptop: ["Display", "Chip", "Memory", "Battery", "Ports", "Weight"],
};

export const emptyDraft = (kind: Kind = "phone"): ProductDraft => ({
  kind,
  brand: "",
  name: "",
  condition: "UK USED",
  price: null,
  old: null,
  goodPrice: null,
  storages: [{ id: "", delta: 0 }],
  colors: [],
  specs: SPEC_KEYS[kind].map((k) => [k, ""]),
  box: [],
  photos: [],
});

/** A product already in the shop, as the form shows it. `photoKeys` are its uploaded photos (none for a built-in photo). */
export function draftFrom(p: Product, photoKeys: string[]): ProductDraft {
  const d = details[p.slug];
  const specs = p.sheet?.specs ?? d?.specs ?? [];
  return {
    kind: p.kind,
    brand: p.brand,
    name: p.name,
    condition: p.condition,
    price: p.price,
    old: p.old > p.price ? p.old : null,
    goodPrice: p.condition === "NEW" ? null : p.price - (p.goodOff ?? GOOD_OFF),
    storages: storagesFor(p).map((s) => ({ ...s })),
    colors: p.colors.map((c) => ({ ...c })),
    specs: specs.map(([k, v]) => [k, v]),
    box: [...(p.sheet?.box ?? d?.box ?? [])],
    photos: photoKeys,
  };
}

const clean = (s: string, max = 80) => s.replace(/\s+/g, " ").trim().slice(0, max);
const STORAGE = /^\d{1,4}\s?(GB|TB)$/i;
const HEX = /^#[0-9a-f]{6}$/i;

/** "1tb", "256 gb" → "1TB", "256GB" */
export const normalizeStorage = (s: string) => s.replace(/\s+/g, "").toUpperCase();

/** What is wrong with a draft, field by field, and the product row it saves as when nothing is. */
export function checkDraft(d: ProductDraft): { errors: DraftErrors; row: Omit<SavedRow, "slug"> | null; photos: string[] } {
  const e: DraftErrors = {};
  const brand = clean(d.brand, 40);
  const name = clean(d.name);
  if (!brand) e.brand = "Enter the brand, like Apple or Samsung.";
  if (name.length < 2) e.name = "Enter the product's name, like iPhone 14 Pro.";
  const okPrice = (n: number | null) => n != null && Number.isInteger(n) && n > 0 && n <= MAX_PRICE;
  if (!okPrice(d.price)) e.price = "Enter the price in naira, like 650,000.";
  if (d.old != null && (!okPrice(d.old) || (d.price != null && d.old <= d.price))) e.old = "The old price should be more than the price, or leave it empty.";
  const used = d.condition !== "NEW";
  if (used && (!okPrice(d.goodPrice) || (d.price != null && d.goodPrice! > d.price)))
    e.goodPrice = "Enter the Good grade price: the same as Excellent or less.";

  const storages: Storage[] = [];
  for (const [k, s] of d.storages.entries()) {
    const id = normalizeStorage(s.id);
    if (!STORAGE.test(id)) e.storages = "Enter each storage size like 128GB or 1TB.";
    else if (storages.some((x) => x.id === id)) e.storages = `${id} is in the list twice.`;
    else if (k > 0 && (s.delta == null || !Number.isInteger(s.delta) || s.delta < 0 || s.delta > MAX_PRICE)) e.storages = `Enter what ${id} adds to the price, or 0.`;
    storages.push({ id, delta: k === 0 ? 0 : (s.delta ?? 0) });
  }
  if (!storages.length) e.storages = "Add at least one storage size.";

  const colors = d.colors.map((c) => ({ name: clean(c.name, 30), hex: c.hex.toLowerCase() }));
  if (!colors.length) e.colors = "Add at least one colour.";
  else if (colors.some((c) => !c.name)) e.colors = "Give every colour a name.";
  else if (colors.some((c) => !HEX.test(c.hex))) e.colors = "Pick a swatch for every colour.";
  else if (new Set(colors.map((c) => c.name.toLowerCase())).size < colors.length) e.colors = "Two colours have the same name.";

  const specs = d.specs.map(([k, v]) => [clean(k, 30), clean(v, 120)] as [string, string]).filter(([k, v]) => k && v);
  if (specs.length > 16) e.specs = "Keep it to 16 spec lines.";
  const box = d.box.map((b) => clean(b, 80)).filter(Boolean).slice(0, 16);

  const photos = [...new Set(d.photos)];
  if (photos.length > MAX_PHOTOS) e.photos = `Up to ${MAX_PHOTOS} photos.`;
  if (photos.some((k) => !isPhotoKey(k))) e.photos = "A photo didn't upload properly. Remove it and add it again.";

  if (Object.keys(e).length) return { errors: e, row: null, photos };
  return {
    errors: e,
    photos,
    row: {
      kind: d.kind,
      brand,
      name,
      condition: d.condition,
      price: d.price!,
      old: d.old,
      goodOff: used ? d.price! - d.goodPrice! : 0,
      storages,
      colors,
      specs,
      box,
    },
  };
}

export type SavedRow = {
  slug: string;
  kind: Kind;
  brand: string;
  name: string;
  condition: Condition;
  price: number;
  old: number | null;
  goodOff: number;
  storages: Storage[];
  colors: Color[];
  specs: [string, string][];
  box: string[];
};

/** "Galaxy A55 5G" → "galaxy-a55-5g" */
export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/["'″”]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "product";

/** Naira typed with or without commas or ₦ → a whole number, or null when empty. */
export function parseNaira(s: string): number | null {
  const digits = s.replace(/[^\d]/g, "");
  return digits ? Math.min(Number(digits), 999_999_999) : null;
}
