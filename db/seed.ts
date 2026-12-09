import "server-only";
import type { DB } from ".";
import { labItemIds } from "@/lib/lab";
import { getProduct } from "@/lib/data";

/**
 * Sample orders and repairs for the in-memory database (local dev and CI only, never Neon),
 * so the console has something to show. Names and numbers are made up.
 */
export async function seedSample(db: DB) {
  const now = Date.now();
  const ago = (h: number) => new Date(now - h * 3_600_000);
  const item = (
    slug: string,
    name: string,
    brand: string,
    kind: "phone" | "laptop",
    variant: string,
    grade: string,
    price: number,
    care = false,
  ) => ({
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
  const base = {
    email: "sample@example.com",
    street: "14 Herbert Macaulay Way",
    state: "Lagos",
    method: "card",
  };
  const orders = [
    {
      id: "VLT-S7K2Q",
      name: "Adaeze Okafor",
      phone: "0803 412 5590",
      area: "Yaba",
      speed: "standard",
      status: "placed",
      placedAt: ago(0.5),
      items: [
        item(
          "iphone-15-pro-max",
          "iPhone 15 Pro Max",
          "Apple",
          "phone",
          "Blue Titanium · 256GB",
          "Excellent",
          1_250_000,
          true,
        ),
      ],
      delivery: 0,
    },
    {
      id: "VLT-S8M4R",
      name: "Tunde Bakare",
      phone: "0809 221 4410",
      area: "Lekki Phase 1",
      speed: "express",
      status: "placed",
      placedAt: ago(1.2),
      items: [
        item(
          "macbook-air-m2",
          'MacBook Air 13" M2',
          "Apple",
          "laptop",
          "Silver · 256GB",
          "Excellent",
          980_000,
        ),
      ],
      delivery: 5_000,
    },
    {
      id: "VLT-S9N6T",
      name: "Ifeoma Nwosu",
      phone: "0812 554 0091",
      area: "Surulere",
      speed: "standard",
      status: "lab_check",
      placedAt: ago(3),
      items: [
        item(
          "galaxy-s24-ultra",
          "Galaxy S24 Ultra",
          "Samsung",
          "phone",
          "Titanium Gray · 512GB",
          "Brand new",
          1_420_000,
        ),
      ],
      delivery: 0,
    },
    {
      id: "VLT-SAP8V",
      name: "Musa Bello",
      phone: "0705 118 3302",
      area: "21 Ikorodu Road",
      speed: "pickup",
      status: "packed",
      placedAt: ago(5),
      items: [
        item(
          "iphone-13",
          "iPhone 13",
          "Apple",
          "phone",
          "Midnight · 128GB",
          "Good",
          420_000,
          true,
        ),
      ],
      delivery: 0,
    },
    {
      id: "VLT-SBQ2W",
      name: "Kemi Adeyemi",
      phone: "0816 700 2290",
      area: "Ikeja GRA",
      speed: "standard",
      status: "out_for_delivery",
      placedAt: ago(22),
      items: [
        item(
          "pixel-8-pro",
          "Pixel 8 Pro",
          "Google",
          "phone",
          "Porcelain · 128GB",
          "Excellent",
          690_000,
        ),
      ],
      delivery: 0,
    },
    {
      id: "VLT-SCR4X",
      name: "Chinedu Obi",
      phone: "0802 990 1184",
      area: "Gbagada",
      speed: "standard",
      status: "delivered",
      placedAt: ago(30),
      items: [
        item(
          "dell-xps-13-plus",
          "XPS 13 Plus",
          "Dell",
          "laptop",
          "Graphite · 512GB",
          "Excellent",
          870_000,
        ),
      ],
      delivery: 0,
    },
  ].map((o) => {
    const subtotal = o.items.reduce(
      (s, i) =>
        s +
        i.price * i.qty +
        (i.care ? (i.kind === "phone" ? 45_000 : 60_000) : 0),
      0,
    );
    return { ...base, ...o, subtotal, total: subtotal + o.delivery };
  });
  await db.order.createMany({ data: orders, skipDuplicates: true });

  const today = new Date();
  const day = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const tomorrow = new Date(now + 86_400_000);
  await db.repairBooking.createMany({
    skipDuplicates: true,
    data: [
      {
        id: "REP-S3H7K",
        name: "Bola Ade",
        phone: "0803 100 2233",
        device: "iPhone 13 Pro",
        problem: "Cracked screen",
        price: 85_000,
        method: "walkin",
        day: day(today),
        slot: "10:00am",
        ready: "12:00pm",
        status: "booked",
        bookedAt: ago(20),
      },
      {
        id: "REP-S4J8M",
        name: "Femi Lawal",
        phone: "0806 552 9910",
        device: "Galaxy S23",
        problem: "Battery drains fast",
        price: 45_000,
        method: "walkin",
        day: day(today),
        slot: "11:30am",
        ready: "12:30pm",
        status: "diagnosing",
        bookedAt: ago(26),
      },
      {
        id: "REP-S5K9N",
        name: "Zainab Yusuf",
        phone: "0814 330 7781",
        device: "MacBook Air M1",
        problem: "Not charging",
        price: 33_000,
        method: "pickup",
        address: "5 Admiralty Way, Lekki",
        day: day(today),
        slot: "2:30pm",
        ready: "3:30pm",
        status: "awaiting_approval",
        bookedAt: ago(28),
      },
      {
        id: "REP-S6L2P",
        name: "Ngozi Eze",
        phone: "0703 902 4412",
        device: "iPhone 12",
        problem: "Back glass",
        price: 60_000,
        method: "walkin",
        day: day(tomorrow),
        slot: "10:00am",
        ready: "1:00pm",
        status: "booked",
        bookedAt: ago(4),
      },
    ],
  });

  await db.statusEvent.createMany({
    skipDuplicates: true,
    data: [
      {
        id: "EV-S1",
        kind: "order",
        refId: "VLT-S9N6T",
        status: "lab_check",
        at: ago(2),
      },
      {
        id: "EV-S2",
        kind: "order",
        refId: "VLT-SAP8V",
        status: "packed",
        at: ago(3),
      },
      {
        id: "EV-S3",
        kind: "order",
        refId: "VLT-SBQ2W",
        status: "out_for_delivery",
        at: ago(1),
      },
      {
        id: "EV-S4",
        kind: "repair",
        refId: "REP-S4J8M",
        status: "diagnosing",
        at: ago(0.7),
      },
    ],
  });

  await seedUnits(db, ago);
  await db.promoCode.createMany({
    skipDuplicates: true,
    data: [
      { code: "VOLT10", kind: "percent", value: 10, maxOff: 50_000, minSubtotal: 200_000, uses: 3, createdAt: ago(72) },
      { code: "FREESHIP", kind: "delivery", value: 0, minSubtotal: 0, maxUses: 100, uses: 12, createdAt: ago(200) },
      { code: "DETTY5K", kind: "amount", value: 5_000, minSubtotal: 0, uses: 41, endsAt: ago(24), createdAt: ago(500) },
    ],
  });
  // Sample contacts so the footer and WhatsApp help links show locally; fees stay at their defaults.
  await db.storeSettings.createMany({
    skipDuplicates: true,
    data: [{ id: 1, whatsapp: "+2348000008658", phone: "+2348000008658", email: "hello@volt.test", address: "21 Ikorodu Road, Yaba, Lagos", instagram: "volt.lagos", x: "voltlagos" }],
  });
}

/** A made-up IMEI with a valid check digit, so the sample units pass the same checks as real ones. */
function sampleImei(n: number) {
  const body =
    `35${String(410_000_000_000 + n * 7919).padStart(12, "0")}`.slice(0, 14);
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    let d = +body[i];
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return body + ((10 - (sum % 10)) % 10);
}

/**
 * Sample stock for most listings (iPhone 13, HP Spectre, MacBook Pro and Z Flip5 are left uncounted,
 * as they would be before their first unit is added). Some units are held for the sample orders.
 */
async function seedUnits(db: DB, ago: (h: number) => Date) {
  type Row = [
    slug: string,
    color: string,
    storage: string,
    grade: string,
    battery: number | null,
    status: string,
    orderId?: string,
    labDone?: number,
  ];
  const rows: Row[] = [
    ["iphone-15-pro-max", "Blue Titanium", "256GB", "excellent", 94, "listed"],
    ["iphone-15-pro-max", "Blue Titanium", "256GB", "excellent", 91, "listed"],
    [
      "iphone-15-pro-max",
      "Blue Titanium",
      "256GB",
      "excellent",
      93,
      "reserved",
      "VLT-S7K2Q",
    ],
    ["iphone-15-pro-max", "Natural Titanium", "256GB", "good", 87, "listed"],
    ["iphone-15-pro-max", "Black Titanium", "512GB", "excellent", 92, "listed"],
    [
      "iphone-15-pro-max",
      "White Titanium",
      "256GB",
      "excellent",
      null,
      "in_lab",
      undefined,
      12,
    ],
    ["macbook-air-m2", "Silver", "256GB", "excellent", 96, "listed"],
    ["macbook-air-m2", "Midnight", "256GB", "good", 86, "listed"],
    ["macbook-air-m2", "Starlight", "256GB", "excellent", null, "in_lab"],
    ["galaxy-s24-ultra", "Titanium Gray", "512GB", "new", null, "listed"],
    ["galaxy-s24-ultra", "Titanium Gray", "512GB", "new", null, "listed"],
    ["galaxy-s24-ultra", "Titanium Black", "512GB", "new", null, "listed"],
    [
      "galaxy-s24-ultra",
      "Titanium Gray",
      "512GB",
      "new",
      null,
      "reserved",
      "VLT-S9N6T",
    ],
    [
      "pixel-8-pro",
      "Porcelain",
      "128GB",
      "excellent",
      91,
      "reserved",
      "VLT-SBQ2W",
    ],
    ["pixel-8-pro", "Obsidian", "128GB", "excellent", 93, "listed"],
    ["pixel-8-pro", "Bay", "128GB", "good", 85, "listed"],
    [
      "dell-xps-13-plus",
      "Graphite",
      "512GB",
      "excellent",
      100,
      "sold",
      "VLT-SCR4X",
    ],
    ["dell-xps-13-plus", "Platinum", "512GB", "excellent", 100, "listed"],
  ];
  const all = (slug: string) =>
    Object.fromEntries(
      labItemIds(getProduct(slug)!.kind).map((id) => [id, true]),
    );
  const some = (slug: string, n: number) =>
    Object.fromEntries(
      labItemIds(getProduct(slug)!.kind)
        .slice(0, n)
        .map((id) => [id, true]),
    );
  await db.unit.createMany({
    skipDuplicates: true,
    data: rows.map(
      ([slug, color, storage, grade, battery, status, orderId, labDone], k) => {
        const kind = getProduct(slug)!.kind;
        const checked = status !== "in_lab";
        return {
          id: `U-S${String(k + 1).padStart(3, "0")}`,
          slug,
          serial:
            kind === "phone"
              ? sampleImei(k + 1)
              : `C02S${String(k + 1).padStart(4, "0")}Q`,
          color,
          storage,
          grade,
          battery,
          status,
          orderId: orderId ?? null,
          cost: null,
          checks: checked ? all(slug) : labDone ? some(slug, labDone) : {},
          checkedAt: checked ? ago(30 + k) : null,
          addedAt: ago(60 + k),
        };
      },
    ),
  });
}
