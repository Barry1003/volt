import "server-only";
import type { CartItem } from "./cart-math";
import { freeUnitsFor, orderUnits } from "./stock";

export const speedLabel = (s: string) => (s === "express" ? "Express" : s === "pickup" ? "Pickup" : "Standard");
export const methodLabel = (m: string) => (m === "card" ? "Card" : m === "transfer" ? "Bank transfer" : "Pay on delivery");

/** Units held for each line, and units on sale that could fill the lines still short (only while they can change). */
export async function unitPanel(id: string, items: CartItem[], status: string) {
  const lines = await orderUnits(id, items);
  const editable = status === "placed" || status === "lab_check";
  return Promise.all(
    lines.map(async (l) => ({ ...l, editable, free: editable && l.missing > 0 ? await freeUnitsFor(l.item.slug, l.grade, l.color, l.storage) : [] })),
  );
}
