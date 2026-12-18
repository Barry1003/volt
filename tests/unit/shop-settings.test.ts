import { describe, expect, it } from "vitest";
import { expressOpen, standardDeliveryDay } from "@/lib/delivery";
import {
  checkPayments,
  checkRepairs,
  checkStore,
  DEFAULT_PAYMENTS,
  DEFAULT_REPAIRS,
  DEFAULT_TIMES,
  hourLabel,
  hoursLabel,
  payMethods,
  repairId,
  warrantyFor,
  warrantyText,
} from "@/lib/shop-settings";

const at = (h: number) => new Date(2026, 11, 9, h, 0);

describe("shop settings", () => {
  it("writes hours the way customers read them", () => {
    expect(hourLabel(9)).toBe("9am");
    expect(hourLabel(12)).toBe("12 noon");
    expect(hourLabel(19)).toBe("7pm");
    expect(hoursLabel({ opensAt: 9, closesAt: 19, closedDays: [] })).toBe("open 9am–7pm");
    expect(hoursLabel({ opensAt: 10, closesAt: 18, closedDays: [0] })).toBe("open 10am–6pm, closed Sun");
  });

  it("checks the store's hours", () => {
    expect(checkStore({ address: "21 Ikorodu Road", hours: { opensAt: 9, closesAt: 9, closedDays: [] }, pickup: true }).closesAt).toMatch(/after opening/);
    expect(checkStore({ address: "21 Ikorodu Road", hours: { opensAt: 9, closesAt: 19, closedDays: [0, 1, 2, 3, 4, 5, 6] }, pickup: true }).form).toMatch(/one day open/);
    expect(checkStore({ address: "21 Ikorodu Road", hours: { opensAt: 9, closesAt: 19, closedDays: [0] }, pickup: false })).toEqual({});
  });

  it("uses the owner's delivery times", () => {
    const later = { ...DEFAULT_TIMES, cutoff: 15, dispatch: 10, expressCutoff: 14 };
    expect(standardDeliveryDay(at(16)).getDate()).toBe(10);
    expect(standardDeliveryDay(at(16), later).getDate()).toBe(11);
    expect(standardDeliveryDay(at(9), later).getHours()).toBe(10);
    expect(expressOpen(at(13), "Lagos", later)).toBe(true);
    expect(expressOpen(at(9), "Lagos", { ...later, express: false })).toBe(false);
  });

  it("offers only the ways to pay that are on, and pay on delivery up to its limit", () => {
    expect(payMethods(DEFAULT_PAYMENTS, 2_000_000)).toEqual(["card", "transfer", "cod"]);
    expect(payMethods({ ...DEFAULT_PAYMENTS, codMax: 500_000 }, 600_000)).toEqual(["card", "transfer"]);
    expect(payMethods({ ...DEFAULT_PAYMENTS, card: false }, 1)).toEqual(["transfer", "cod"]);
    expect(checkPayments({ card: false, transfer: false, cod: false, codMax: null }).form).toMatch(/at least one/);
    expect(checkPayments({ ...DEFAULT_PAYMENTS, codMax: 10 }).codMax).toBeTruthy();
  });

  it("names warranties", () => {
    expect(warrantyText(12)).toBe("1-year warranty");
    expect(warrantyText(18)).toBe("18-month warranty");
    expect(warrantyText(0)).toBe("No warranty");
    expect(warrantyFor("Brand new", { newMonths: 24, usedMonths: 3 })).toBe("2-year warranty");
    expect(warrantyFor("Good", { newMonths: 24, usedMonths: 3 })).toBe("3-month warranty");
  });

  it("checks the repairs list", () => {
    expect(checkRepairs(DEFAULT_REPAIRS)).toEqual({});
    const bad = checkRepairs([{ ...DEFAULT_REPAIRS[0], label: "", price: -1 }]);
    expect(bad.rows?.[0]?.label).toBeTruthy();
    expect(bad.rows?.[0]?.price).toBeTruthy();
    expect(checkRepairs(DEFAULT_REPAIRS.map((r) => ({ ...r, hidden: true }))).form).toMatch(/at least one/);
    expect(repairId("Face ID", ["face-id"])).toBe("face-id-2");
  });
});
