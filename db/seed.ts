import "server-only";
import type { DB } from ".";
import { order, repairBooking, statusEvent } from "./schema";

/**
 * Sample orders and repairs for the in-memory database (local dev and CI only, never Neon),
 * so the console has something to show. Names and numbers are made up.
 */
export async function seedSample(db: DB) {
  const now = Date.now();
  const ago = (h: number) => new Date(now - h * 3_600_000);
  const item = (slug: string, name: string, brand: string, kind: "phone" | "laptop", variant: string, grade: string, price: number, care = false) => ({
    id: `${slug}-${grade}`,
    slug,
    name,
    brand,
    kind,
    variant,
    grade,
    price,
    qty: 1,
    image: `/products/${slug}.webp`,
    care,
  });
  const base = { email: "sample@example.com", street: "14 Herbert Macaulay Way", state: "Lagos", method: "card" };
  const orders = [
    { id: "VLT-S7K2Q", name: "Adaeze Okafor", phone: "0803 412 5590", area: "Yaba", speed: "standard", status: "placed", placedAt: ago(0.5), items: [item("iphone-15-pro-max", "iPhone 15 Pro Max", "Apple", "phone", "Blue Titanium · 256GB", "Excellent", 1_250_000, true)], delivery: 0 },
    { id: "VLT-S8M4R", name: "Tunde Bakare", phone: "0809 221 4410", area: "Lekki Phase 1", speed: "express", status: "placed", placedAt: ago(1.2), items: [item("macbook-air-m2", "MacBook Air 13\" M2", "Apple", "laptop", "Silver · 256GB", "Excellent", 980_000)], delivery: 5_000 },
    { id: "VLT-S9N6T", name: "Ifeoma Nwosu", phone: "0812 554 0091", area: "Surulere", speed: "standard", status: "lab_check", placedAt: ago(3), items: [item("galaxy-s24-ultra", "Galaxy S24 Ultra", "Samsung", "phone", "Titanium Gray · 512GB", "Brand new", 1_420_000)], delivery: 0 },
    { id: "VLT-SAP8V", name: "Musa Bello", phone: "0705 118 3302", area: "21 Ikorodu Road", speed: "pickup", status: "packed", placedAt: ago(5), items: [item("iphone-13", "iPhone 13", "Apple", "phone", "Midnight · 128GB", "Good", 420_000, true)], delivery: 0 },
    { id: "VLT-SBQ2W", name: "Kemi Adeyemi", phone: "0816 700 2290", area: "Ikeja GRA", speed: "standard", status: "out_for_delivery", placedAt: ago(22), items: [item("pixel-8-pro", "Pixel 8 Pro", "Google", "phone", "Porcelain · 128GB", "Excellent", 690_000)], delivery: 0 },
    { id: "VLT-SCR4X", name: "Chinedu Obi", phone: "0802 990 1184", area: "Gbagada", speed: "standard", status: "delivered", placedAt: ago(30), items: [item("dell-xps-13-plus", "XPS 13 Plus", "Dell", "laptop", "Graphite · 512GB", "Brand new", 870_000)], delivery: 0 },
  ].map((o) => {
    const subtotal = o.items.reduce((s, i) => s + i.price * i.qty + (i.care ? (i.kind === "phone" ? 45_000 : 60_000) : 0), 0);
    return { ...base, ...o, subtotal, total: subtotal + o.delivery };
  });
  await db.insert(order).values(orders).onConflictDoNothing();

  const today = new Date();
  const day = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const tomorrow = new Date(now + 86_400_000);
  await db
    .insert(repairBooking)
    .values([
      { id: "REP-S3H7K", name: "Bola Ade", phone: "0803 100 2233", device: "iPhone 13 Pro", problem: "Cracked screen", price: 85_000, method: "walkin", day: day(today), slot: "10:00am", ready: "12:00pm", status: "booked", bookedAt: ago(20) },
      { id: "REP-S4J8M", name: "Femi Lawal", phone: "0806 552 9910", device: "Galaxy S23", problem: "Battery drains fast", price: 45_000, method: "walkin", day: day(today), slot: "11:30am", ready: "12:30pm", status: "diagnosing", bookedAt: ago(26) },
      { id: "REP-S5K9N", name: "Zainab Yusuf", phone: "0814 330 7781", device: "MacBook Air M1", problem: "Not charging", price: 33_000, method: "pickup", address: "5 Admiralty Way, Lekki", day: day(today), slot: "2:30pm", ready: "3:30pm", status: "awaiting_approval", bookedAt: ago(28) },
      { id: "REP-S6L2P", name: "Ngozi Eze", phone: "0703 902 4412", device: "iPhone 12", problem: "Back glass", price: 60_000, method: "walkin", day: day(tomorrow), slot: "10:00am", ready: "1:00pm", status: "booked", bookedAt: ago(4) },
    ])
    .onConflictDoNothing();

  await db
    .insert(statusEvent)
    .values([
      { id: "EV-S1", kind: "order", refId: "VLT-S9N6T", status: "lab_check", at: ago(2) },
      { id: "EV-S2", kind: "order", refId: "VLT-SAP8V", status: "packed", at: ago(3) },
      { id: "EV-S3", kind: "order", refId: "VLT-SBQ2W", status: "out_for_delivery", at: ago(1) },
      { id: "EV-S4", kind: "repair", refId: "REP-S4J8M", status: "diagnosing", at: ago(0.7) },
    ])
    .onConflictDoNothing();
}
