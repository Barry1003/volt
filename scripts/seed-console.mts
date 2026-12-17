/**
 * Seed the Neon database with dummy data so the console has something to show.
 * Run: npx tsx scripts/seed-console.mts
 * Remove: npx tsx scripts/seed-console.mts --clean
 */
import "dotenv/config";
import { PrismaClient } from "../db/generated/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

const url = process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL not set"); process.exit(1); }

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

const CLEAN = process.argv.includes("--clean");

const ORDER_IDS = ["VLT-D1A2B", "VLT-D3C4D", "VLT-D5E6F", "VLT-D7G8H", "VLT-D9I0J", "VLT-DKBLM", "VLT-DCNOP", "VLT-DEQRS"];
const REPAIR_IDS = ["REP-D1A2B", "REP-D3C4D", "REP-D5E6F", "REP-D7G8H"];
const UNIT_IDS = Array.from({ length: 18 }, (_, i) => `U-D${String(i + 1).padStart(3, "0")}`);
const EVENT_IDS = ["EV-D1", "EV-D2", "EV-D3", "EV-D4", "EV-D5", "EV-D6", "EV-D7", "EV-D8", "EV-D9", "EV-D10", "EV-D11"];
const PROMO_CODES = ["VOLTDEMO", "FREESHIP", "DETTY10K"];

if (CLEAN) {
  console.log("Removing dummy data...");
  await db.statusEvent.deleteMany({ where: { id: { in: EVENT_IDS } } });
  await db.unit.deleteMany({ where: { id: { in: UNIT_IDS } } });
  await db.order.deleteMany({ where: { id: { in: ORDER_IDS } } });
  await db.repairBooking.deleteMany({ where: { id: { in: REPAIR_IDS } } });
  await db.promoCode.deleteMany({ where: { code: { in: PROMO_CODES } } });
  console.log("Done.");
  await db.$disconnect();
  process.exit(0);
}

const now = Date.now();
const ago = (h: number) => new Date(now - h * 3_600_000);
const day = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const today = new Date();
const tomorrow = new Date(now + 86_400_000);

const item = (
  slug: string, name: string, brand: string, kind: "phone" | "laptop",
  variant: string, grade: string, price: number, care = false,
) => ({ id: `${slug}-${grade}`, slug, name, brand, kind, variant, grade, price, qty: 1, image: `/products/${slug}.webp`, care });

const base = { email: "sample@example.com", street: "14 Herbert Macaulay Way", state: "Lagos", method: "card" as const };

const orders = [
  {
    id: "VLT-D1A2B", name: "Adaeze Okafor", phone: "0803 412 5590", area: "Yaba",
    speed: "standard", status: "placed", placedAt: ago(0.3),
    items: [item("iphone-15-pro-max", "iPhone 15 Pro Max", "Apple", "phone", "Blue Titanium · 256GB", "Excellent", 1_250_000, true)],
    delivery: 0,
  },
  {
    id: "VLT-D3C4D", name: "Tunde Bakare", phone: "0809 221 4410", area: "Lekki Phase 1",
    speed: "express", status: "placed", placedAt: ago(1),
    items: [item("macbook-air-m2", 'MacBook Air 13" M2', "Apple", "laptop", "Silver · 256GB", "Excellent", 980_000)],
    delivery: 5_000,
  },
  {
    id: "VLT-D5E6F", name: "Ifeoma Nwosu", phone: "0812 554 0091", area: "Surulere",
    speed: "standard", status: "lab_check", placedAt: ago(3),
    items: [item("galaxy-s24-ultra", "Galaxy S24 Ultra", "Samsung", "phone", "Titanium Gray · 512GB", "Brand new", 1_420_000)],
    delivery: 0,
  },
  {
    id: "VLT-D7G8H", name: "Musa Bello", phone: "0705 118 3302", area: "Ikorodu Road",
    speed: "pickup", status: "packed", placedAt: ago(5),
    items: [item("iphone-13", "iPhone 13", "Apple", "phone", "Midnight · 128GB", "Good", 420_000, true)],
    delivery: 0,
  },
  {
    id: "VLT-D9I0J", name: "Kemi Adeyemi", phone: "0816 700 2290", area: "Ikeja GRA",
    speed: "standard", status: "out_for_delivery", placedAt: ago(22),
    items: [item("pixel-8-pro", "Pixel 8 Pro", "Google", "phone", "Porcelain · 128GB", "Excellent", 690_000)],
    delivery: 3_500,
  },
  {
    id: "VLT-DKBLM", name: "Chinedu Obi", phone: "0802 990 1184", area: "Gbagada",
    speed: "standard", status: "delivered", placedAt: ago(48),
    items: [item("dell-xps-13-plus", "XPS 13 Plus", "Dell", "laptop", "Graphite · 512GB", "Excellent", 870_000)],
    delivery: 0,
  },
  {
    id: "VLT-DCNOP", name: "Folake Adesanya", phone: "0901 322 7781", area: "Victoria Island",
    speed: "express", status: "placed", placedAt: ago(0.1),
    items: [
      item("galaxy-s24-ultra", "Galaxy S24 Ultra", "Samsung", "phone", "Titanium Black · 256GB", "Brand new", 1_250_000),
      item("iphone-15-pro-max", "iPhone 15 Pro Max", "Apple", "phone", "Natural Titanium · 256GB", "Excellent", 1_250_000),
    ],
    delivery: 0,
  },
  {
    id: "VLT-DEQRS", name: "Obinna Agu", phone: "0708 445 6612", area: "Maryland",
    speed: "standard", status: "cancelled", placedAt: ago(72),
    items: [item("macbook-air-m2", 'MacBook Air 13" M2', "Apple", "laptop", "Midnight · 256GB", "Good", 900_000)],
    delivery: 3_500,
  },
].map((o) => {
  const subtotal = o.items.reduce((s, i) => s + i.price * i.qty + (i.care ? (i.kind === "phone" ? 45_000 : 60_000) : 0), 0);
  return { ...base, ...o, subtotal, total: subtotal + o.delivery };
});

console.log("Seeding orders...");
for (const o of orders) {
  await db.order.upsert({ where: { id: o.id }, update: o, create: o });
}

console.log("Seeding repairs...");
const repairs = [
  { id: "REP-D1A2B", name: "Bola Ade", phone: "0803 100 2233", device: "iPhone 13 Pro", problem: "Cracked screen", price: 85_000, method: "walkin", day: day(today), slot: "10:00am", ready: "12:00pm", status: "booked", bookedAt: ago(20) },
  { id: "REP-D3C4D", name: "Femi Lawal", phone: "0806 552 9910", device: "Galaxy S23", problem: "Battery drains fast", price: 45_000, method: "walkin", day: day(today), slot: "11:30am", ready: "12:30pm", status: "diagnosing", bookedAt: ago(26) },
  { id: "REP-D5E6F", name: "Zainab Yusuf", phone: "0814 330 7781", device: "MacBook Air M1", problem: "Not charging", price: 33_000, method: "pickup", address: "5 Admiralty Way, Lekki", day: day(today), slot: "2:30pm", ready: "3:30pm", status: "awaiting_approval", bookedAt: ago(28) },
  { id: "REP-D7G8H", name: "Ngozi Eze", phone: "0703 902 4412", device: "iPhone 12", problem: "Back glass", price: 60_000, method: "walkin", day: day(tomorrow), slot: "10:00am", ready: "1:00pm", status: "booked", bookedAt: ago(4) },
];
for (const r of repairs) {
  await db.repairBooking.upsert({ where: { id: r.id }, update: r, create: r });
}

console.log("Seeding status events...");
const events = [
  { id: "EV-D1", kind: "order", refId: "VLT-D5E6F", status: "lab_check", at: ago(2) },
  { id: "EV-D2", kind: "order", refId: "VLT-D7G8H", status: "lab_check", at: ago(4.5) },
  { id: "EV-D3", kind: "order", refId: "VLT-D7G8H", status: "packed", at: ago(3.5) },
  { id: "EV-D4", kind: "order", refId: "VLT-D9I0J", status: "lab_check", at: ago(20) },
  { id: "EV-D5", kind: "order", refId: "VLT-D9I0J", status: "packed", at: ago(18) },
  { id: "EV-D6", kind: "order", refId: "VLT-D9I0J", status: "out_for_delivery", at: ago(1) },
  { id: "EV-D7", kind: "order", refId: "VLT-DKBLM", status: "lab_check", at: ago(46) },
  { id: "EV-D8", kind: "order", refId: "VLT-DKBLM", status: "packed", at: ago(44) },
  { id: "EV-D9", kind: "order", refId: "VLT-DKBLM", status: "out_for_delivery", at: ago(40) },
  { id: "EV-D10", kind: "order", refId: "VLT-DKBLM", status: "delivered", at: ago(36) },
  { id: "EV-D11", kind: "repair", refId: "REP-D3C4D", status: "diagnosing", at: ago(0.7) },
];
for (const e of events) {
  await db.statusEvent.upsert({ where: { id: e.id }, update: e, create: e });
}

console.log("Seeding units...");
function sampleImei(n: number) {
  const body = `35${String(410_000_000_000 + n * 7919).padStart(12, "0")}`.slice(0, 14);
  let sum = 0;
  for (let i = 0; i < 14; i++) { let d = +body[i]; if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; } sum += d; }
  return body + ((10 - (sum % 10)) % 10);
}

type UnitRow = [slug: string, color: string, storage: string, grade: string, battery: number | null, status: string, orderId?: string];
const unitRows: UnitRow[] = [
  ["iphone-15-pro-max", "Blue Titanium", "256GB", "excellent", 94, "listed"],
  ["iphone-15-pro-max", "Blue Titanium", "256GB", "excellent", 91, "listed"],
  ["iphone-15-pro-max", "Blue Titanium", "256GB", "excellent", 93, "reserved", "VLT-D1A2B"],
  ["iphone-15-pro-max", "Natural Titanium", "256GB", "good", 87, "listed"],
  ["iphone-15-pro-max", "Black Titanium", "512GB", "excellent", 92, "listed"],
  ["iphone-15-pro-max", "White Titanium", "256GB", "excellent", null, "in_lab"],
  ["macbook-air-m2", "Silver", "256GB", "excellent", 96, "listed"],
  ["macbook-air-m2", "Midnight", "256GB", "good", 86, "listed"],
  ["macbook-air-m2", "Starlight", "256GB", "excellent", null, "in_lab"],
  ["galaxy-s24-ultra", "Titanium Gray", "512GB", "new", null, "listed"],
  ["galaxy-s24-ultra", "Titanium Gray", "512GB", "new", null, "listed"],
  ["galaxy-s24-ultra", "Titanium Black", "512GB", "new", null, "listed"],
  ["galaxy-s24-ultra", "Titanium Gray", "512GB", "new", null, "reserved", "VLT-D5E6F"],
  ["pixel-8-pro", "Porcelain", "128GB", "excellent", 91, "reserved", "VLT-D9I0J"],
  ["pixel-8-pro", "Obsidian", "128GB", "excellent", 93, "listed"],
  ["pixel-8-pro", "Bay", "128GB", "good", 85, "listed"],
  ["dell-xps-13-plus", "Graphite", "512GB", "excellent", 100, "sold", "VLT-DKBLM"],
  ["dell-xps-13-plus", "Platinum", "512GB", "excellent", 100, "listed"],
];

for (let k = 0; k < unitRows.length; k++) {
  const [slug, color, storage, grade, battery, status, orderId] = unitRows[k];
  const kind = ["macbook-air-m2", "dell-xps-13-plus"].includes(slug) ? "laptop" : "phone";
  const id = UNIT_IDS[k];
  const serial = kind === "phone" ? sampleImei(k + 100) : `C02D${String(k + 1).padStart(4, "0")}Q`;
  const checked = status !== "in_lab";
  const data = {
    id, slug, serial, color, storage, grade, battery,
    status, orderId: orderId ?? null, cost: null,
    checks: checked ? {} : {},
    checkedAt: checked ? ago(30 + k) : null,
    addedAt: ago(60 + k),
  };
  await db.unit.upsert({ where: { id }, update: data, create: data });
}

console.log("Seeding promo codes...");
const promos = [
  { code: "VOLTDEMO", kind: "percent", value: 10, maxOff: 50_000, minSubtotal: 200_000, uses: 3, createdAt: ago(72) },
  { code: "FREESHIP", kind: "delivery", value: 0, minSubtotal: 0, maxUses: 100, uses: 12, createdAt: ago(200) },
  { code: "DETTY10K", kind: "amount", value: 10_000, minSubtotal: 0, uses: 41, endsAt: ago(24), createdAt: ago(500) },
];
for (const p of promos) {
  await db.promoCode.upsert({ where: { code: p.code }, update: p, create: p });
}

console.log("Seeding store settings...");
await db.storeSettings.upsert({
  where: { id: 1 },
  update: { whatsapp: "+2348000008658", phone: "+2348000008658", email: "hello@volt.ng", address: "21 Ikorodu Road, Yaba, Lagos", instagram: "volt.lagos", x: "voltlagos" },
  create: { id: 1, whatsapp: "+2348000008658", phone: "+2348000008658", email: "hello@volt.ng", address: "21 Ikorodu Road, Yaba, Lagos", instagram: "volt.lagos", x: "voltlagos" },
});

console.log("\nDone! Seeded:");
console.log(`  ${orders.length} orders (placed, lab_check, packed, out_for_delivery, delivered, cancelled)`);
console.log(`  ${repairs.length} repairs`);
console.log(`  ${unitRows.length} units`);
console.log(`  ${promos.length} promo codes`);
console.log(`  ${events.length} status events`);
console.log(`  Store settings`);
console.log(`\nRun with --clean to remove dummy data.`);

await db.$disconnect();
