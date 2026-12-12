import { describe, expect, it } from "vitest";
import { getProduct, gradePrice, photosOf, sheetFor, storagesFor } from "@/lib/data";
import { checkDraft, draftFrom, emptyDraft, parseNaira, slugify, type ProductDraft } from "@/lib/product-draft";

const good: ProductDraft = {
  ...emptyDraft(),
  brand: " Tecno ",
  name: "Camon  30",
  condition: "UK USED",
  price: 280_000,
  goodPrice: 250_000,
  old: 320_000,
  storages: [{ id: "256gb", delta: 0 }, { id: "512 GB", delta: 40_000 }],
  colors: [{ name: "Black", hex: "#1F2023" }],
  specs: [["Display", '6.78" AMOLED'], ["Chip", ""]],
  box: ["Phone", " ", "Cable"],
  photos: ["products/new/abc123xyz9.webp"],
};

describe("checkDraft", () => {
  it("turns a good draft into a clean row", () => {
    const { errors, row } = checkDraft(good);
    expect(errors).toEqual({});
    expect(row).toMatchObject({
      brand: "Tecno",
      name: "Camon 30",
      goodOff: 30_000,
      storages: [{ id: "256GB", delta: 0 }, { id: "512GB", delta: 40_000 }],
      colors: [{ name: "Black", hex: "#1f2023" }],
      specs: [["Display", '6.78" AMOLED']],
      box: ["Phone", "Cable"],
    });
  });
  it("says what is missing", () => {
    const { errors, row } = checkDraft(emptyDraft());
    expect(row).toBeNull();
    expect(Object.keys(errors).sort()).toEqual(["brand", "colors", "goodPrice", "name", "price", "storages"]);
  });
  it("catches prices that don't add up", () => {
    expect(checkDraft({ ...good, goodPrice: 300_000 }).errors.goodPrice).toBeTruthy();
    expect(checkDraft({ ...good, old: 200_000 }).errors.old).toBeTruthy();
    expect(checkDraft({ ...good, condition: "NEW", goodPrice: null }).row?.goodOff).toBe(0);
  });
  it("catches repeated sizes and colours, and bad photo keys", () => {
    expect(checkDraft({ ...good, storages: [{ id: "256GB", delta: 0 }, { id: "256gb", delta: 1 }] }).errors.storages).toMatch(/twice/);
    expect(checkDraft({ ...good, colors: [good.colors[0], { name: "black", hex: "#000000" }] }).errors.colors).toBeTruthy();
    expect(checkDraft({ ...good, photos: ["../../etc/passwd"] }).errors.photos).toBeTruthy();
  });
});

describe("built-in products in the form", () => {
  it("round-trips: a built-in product saves with the same prices and sizes", () => {
    const p = getProduct("iphone-15-pro-max")!;
    const { row } = checkDraft(draftFrom(p, []));
    expect(row).toMatchObject({ price: p.price, old: p.old, goodOff: 130_000, storages: storagesFor(p) });
    expect(row!.specs).toEqual(sheetFor(p).specs);
  });
});

describe("prices and photos", () => {
  it("prices each grade", () => {
    const p = getProduct("iphone-13")!;
    expect(gradePrice(p, "excellent")).toBe(p.price);
    expect(gradePrice(p, "good")).toBe(p.price - 130_000);
    expect(gradePrice({ price: 300_000, goodOff: 20_000 }, "good")).toBe(280_000);
  });
  it("lists every photo, cover first", () => {
    expect(photosOf({ image: "/a.webp" })).toEqual(["/a.webp"]);
    expect(photosOf({ image: "/a.webp", photos: ["/b", "/c"] })).toEqual(["/b", "/c"]);
  });
});

describe("helpers", () => {
  it("slugify", () => {
    expect(slugify('MacBook Air 13" M2')).toBe("macbook-air-13-m2");
    expect(slugify("Galaxy A55 5G")).toBe("galaxy-a55-5g");
    expect(slugify("!!!")).toBe("product");
  });
  it("parseNaira", () => {
    expect(parseNaira("₦1,250,000")).toBe(1_250_000);
    expect(parseNaira("")).toBeNull();
  });
});
