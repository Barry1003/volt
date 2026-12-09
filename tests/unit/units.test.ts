import { describe, expect, it } from "vitest";
import { labItemIds, labProgress, labSections } from "@/lib/lab";
import { batteryFits, checkUnitDraft, gradeIdFromLabel, inStock, isImei, isSerial, parseVariant, stockKey } from "@/lib/units";

describe("lab checklist", () => {
  it.each(["phone", "laptop"] as const)("has 40 distinct points for a %s", (kind) => {
    const ids = labItemIds(kind);
    expect(ids).toHaveLength(40);
    expect(new Set(ids).size).toBe(40);
    expect(labSections(kind).every((s) => s.items.length > 0)).toBe(true);
  });

  it("counts progress and ignores unknown or unticked ids", () => {
    const ids = labItemIds("phone");
    expect(labProgress("phone", {})).toEqual({ done: 0, total: 40, complete: false });
    expect(labProgress("phone", { [ids[0]]: true, [ids[1]]: false, nonsense: true }).done).toBe(1);
    expect(labProgress("phone", Object.fromEntries(ids.map((i) => [i, true]))).complete).toBe(true);
  });
});

describe("unit rules", () => {
  it("checks IMEI check digits", () => {
    expect(isImei("490154203237518")).toBe(true);
    expect(isImei("49 015420 323751 8")).toBe(true);
    expect(isImei("490154203237517")).toBe(false);
    expect(isImei("4901542032375")).toBe(false);
  });

  it("accepts laptop serials", () => {
    expect(isSerial("C02XG2JHJGH5")).toBe(true);
    expect(isSerial("abc")).toBe(false);
  });

  it("reads colour and storage from a cart variant, even when the colour has a dot", () => {
    expect(parseVariant("Blue Titanium · 256GB")).toEqual({ color: "Blue Titanium", storage: "256GB" });
    expect(parseVariant("Space · Black · 1TB")).toEqual({ color: "Space · Black", storage: "1TB" });
  });

  it("maps grade labels to ids", () => {
    expect(gradeIdFromLabel("Brand new")).toBe("new");
    expect(gradeIdFromLabel("Good")).toBe("good");
    expect(gradeIdFromLabel("Mint")).toBeUndefined();
  });

  it("only lets a unit be listed in a grade its listing is sold in", () => {
    const ok = { slug: "iphone-13", serial: "490154203237518", color: "Midnight", storage: "128GB", grade: "good" };
    expect(checkUnitDraft(ok)).toEqual({});
    expect(checkUnitDraft({ ...ok, grade: "new" }).grade).toBeTruthy(); // UK used can't be Brand new
    expect(checkUnitDraft({ ...ok, slug: "galaxy-s24-ultra", color: "Titanium Gray", storage: "512GB", grade: "new" })).toEqual({});
    expect(checkUnitDraft({ ...ok, color: "Pink" }).color).toBeTruthy();
    expect(checkUnitDraft({ ...ok, storage: "64GB" }).storage).toBeTruthy();
    expect(checkUnitDraft({ ...ok, serial: "123" }).serial).toMatch(/IMEI/);
    expect(checkUnitDraft({ ...ok, slug: "nope" }).slug).toBeTruthy();
    expect(checkUnitDraft({ ...ok, slug: "macbook-air-m2", serial: "C02XG2JHJGH5", color: "Silver", storage: "256GB", grade: "excellent" })).toEqual({});
  });

  it("holds battery health to the grade's promise", () => {
    expect(batteryFits("excellent", 90)).toBe(true);
    expect(batteryFits("excellent", 89)).toBe(false);
    expect(batteryFits("good", 85)).toBe(true);
    expect(batteryFits("good", null)).toBe(false);
    expect(batteryFits("new", null)).toBe(true);
  });

  it("counts stock for an exact choice", () => {
    const pick = { grade: "excellent", storage: "256GB", color: "Blue Titanium" };
    const stock = { counts: { [stockKey(pick)]: 2 }, battery: {}, checkedAt: null };
    expect(inStock(stock, pick)).toBe(2);
    expect(inStock(stock, { ...pick, color: "Natural Titanium" })).toBe(0);
  });
});
