import { careFor, DELIVERY_FEE, EXPRESS_FEE, FREE_DELIVERY_FROM, Kind } from "./data";

export type CartItem = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  kind: Kind;
  variant: string;
  grade: string;
  price: number;
  qty: number;
  image: string;
  care: boolean;
};

export type NewItem = Omit<CartItem, "id" | "qty"> & { qty?: number };

export const MAX_QTY = 9;

/** One cart line per product, variant and grade. */
export const lineId = (i: Pick<CartItem, "slug" | "variant" | "grade">) => `${i.slug}|${i.variant}|${i.grade}`;

/** Adds an item, merging it into an existing line when the product, variant and grade match. */
export function addItem(items: CartItem[], input: NewItem): { items: CartItem[]; added: CartItem } {
  const id = lineId(input);
  const qty = input.qty ?? 1;
  const existing = items.find((i) => i.id === id);
  const { qty: _ignored, ...rest } = input;
  void _ignored;
  const added: CartItem = existing
    ? { ...existing, qty: Math.min(MAX_QTY, existing.qty + qty), care: existing.care || input.care }
    : { ...rest, id, qty: Math.min(MAX_QTY, qty) };
  return { items: existing ? items.map((i) => (i.id === id ? added : i)) : [...items, added], added };
}

export const setQty = (items: CartItem[], id: string, qty: number) =>
  items.map((i) => (i.id === id ? { ...i, qty: Math.max(1, Math.min(MAX_QTY, qty)) } : i));

export function totals(items: CartItem[]) {
  const itemsTotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const careTotal = items.reduce((s, i) => s + (i.care ? careFor(i.kind) * i.qty : 0), 0);
  return { count: items.reduce((s, i) => s + i.qty, 0), itemsTotal, careTotal, subtotal: itemsTotal + careTotal };
}

export type Speed = "standard" | "express" | "pickup";

/** What delivery costs. Staff change these in Console > Settings; these are the defaults until they do. */
export type Fees = { standard: number; express: number; freeFrom: number };
export const DEFAULT_FEES: Fees = { standard: DELIVERY_FEE, express: EXPRESS_FEE, freeFrom: FREE_DELIVERY_FROM };

/** Delivery fee: standard is free from `freeFrom`, express always costs `express`, pickup is free. */
export function deliveryFee(subtotal: number, speed: Speed = "standard", fees: Fees = DEFAULT_FEES) {
  if (speed === "pickup") return 0;
  if (speed === "express") return fees.express;
  return subtotal >= fees.freeFrom ? 0 : fees.standard;
}

/** "1 item", "3 items" */
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
