import { describe, expect, it } from "vitest";
import { addItem, CartItem, deliveryFee, NewItem, plural, setQty, totals } from "@/lib/cart-math";
import { defaultGrade, DELIVERY_FEE, EXPRESS_FEE, getProduct, gradesFor } from "@/lib/data";
import { warrantyFor } from "@/lib/shop-settings";

const galaxy = getProduct("galaxy-s24-ultra")!;
const item = (over: Partial<NewItem> = {}): NewItem => ({
  slug: galaxy.slug,
  name: galaxy.name,
  brand: galaxy.brand,
  kind: galaxy.kind,
  variant: "Titanium Gray · 512GB",
  grade: defaultGrade(galaxy.condition),
  price: galaxy.price,
  image: galaxy.image,
  care: false,
  ...over,
});

describe("addItem", () => {
  it("merges the same product, variant and grade into one line", () => {
    let items: CartItem[] = [];
    items = addItem(items, item()).items;
    items = addItem(items, item({ qty: 2 })).items;
    expect(items).toHaveLength(1);
    expect(items[0].qty).toBe(3);
  });

  it("keeps different grades or variants apart", () => {
    let items: CartItem[] = [];
    items = addItem(items, item()).items;
    items = addItem(items, item({ variant: "Titanium Black · 512GB" })).items;
    expect(items).toHaveLength(2);
  });

  it("never goes past 9 of one line", () => {
    let items: CartItem[] = [];
    items = addItem(items, item({ qty: 8 })).items;
    items = addItem(items, item({ qty: 5 })).items;
    expect(items[0].qty).toBe(9);
    expect(setQty(items, items[0].id, 0)[0].qty).toBe(1);
  });

  it("keeps Volt Care once it was added", () => {
    let items: CartItem[] = [];
    items = addItem(items, item({ care: true })).items;
    items = addItem(items, item({ care: false })).items;
    expect(items[0].care).toBe(true);
  });
});

describe("totals and delivery", () => {
  it("adds Volt Care per unit", () => {
    const { items } = addItem([], item({ qty: 2, care: true }));
    const t = totals(items);
    expect(t.count).toBe(2);
    expect(t.itemsTotal).toBe(galaxy.price * 2);
    expect(t.careTotal).toBe(45_000 * 2);
    expect(t.subtotal).toBe(t.itemsTotal + t.careTotal);
  });

  it("charges standard delivery below ₦500,000 only", () => {
    expect(deliveryFee(499_999)).toBe(DELIVERY_FEE);
    expect(deliveryFee(500_000)).toBe(0);
    expect(deliveryFee(2_000_000, "express")).toBe(EXPRESS_FEE);
    expect(deliveryFee(10, "pickup")).toBe(0);
  });

  it("uses the fees staff saved", () => {
    const fees = { standard: 4_000, express: 7_500, freeFrom: 300_000 };
    expect(deliveryFee(299_999, "standard", fees)).toBe(4_000);
    expect(deliveryFee(300_000, "standard", fees)).toBe(0);
    expect(deliveryFee(300_000, "express", fees)).toBe(7_500);
    expect(deliveryFee(300_000, "pickup", fees)).toBe(0);
  });

  it("writes counts in plain English", () => {
    expect(plural(1, "item")).toBe("1 item");
    expect(plural(3, "item")).toBe("3 items");
  });
});

describe("grades", () => {
  it("sells sealed devices only as Brand new, used ones as Excellent or Good", () => {
    expect(gradesFor("NEW").map((g) => g.label)).toEqual(["Brand new"]);
    expect(gradesFor("UK USED").map((g) => g.label)).toEqual(["Excellent", "Good"]);
    expect(defaultGrade("NEW")).toBe("Brand new");
    expect(defaultGrade("REFURBISHED")).toBe("Excellent");
  });

  it("gives the warranty that matches the grade", () => {
    expect(warrantyFor("Brand new")).toBe("1-year warranty");
    expect(warrantyFor("Excellent")).toBe("6-month warranty");
  });
});
