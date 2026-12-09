import { describe, expect, it } from "vitest";
import { expressOpen, relDay, standardDeliveryDay } from "@/lib/delivery";
import { makeId } from "@/lib/ids";
import { isEmail, isNigerianPhone } from "@/lib/validate";

const at = (y: number, m: number, d: number, h: number, min = 0) => new Date(y, m - 1, d, h, min);

describe("standard delivery day", () => {
  it("is the next morning when ordered by 6pm", () => {
    const d = standardDeliveryDay(at(2026, 12, 9, 17, 59));
    expect([d.getDate(), d.getHours()]).toEqual([10, 9]);
  });
  it("is the morning after next when ordered after 6pm", () => {
    expect(standardDeliveryDay(at(2026, 12, 9, 18, 5)).getDate()).toBe(11);
  });
  it("crosses month ends", () => {
    expect(standardDeliveryDay(at(2026, 12, 31, 10)).getMonth()).toBe(0);
  });
});

describe("express", () => {
  it("is open before noon in Lagos only", () => {
    expect(expressOpen(at(2026, 12, 9, 11, 59))).toBe(true);
    expect(expressOpen(at(2026, 12, 9, 12, 0))).toBe(false);
    expect(expressOpen(at(2026, 12, 9, 9), "Kano")).toBe(false);
  });
});

describe("relDay", () => {
  const now = at(2026, 12, 9, 23, 30);
  it("names nearby days", () => {
    expect(relDay(at(2026, 12, 9, 1), now)).toBe("today");
    expect(relDay(at(2026, 12, 10, 9), now)).toBe("tomorrow");
    expect(relDay(at(2026, 12, 8, 9), now)).toBe("yesterday");
    expect(relDay(at(2026, 12, 14, 9), now)).toBe("Mon 14 Dec");
  });
});

describe("validation", () => {
  it("accepts Nigerian phone numbers in local or international form", () => {
    expect(isNigerianPhone("0803 412 5590")).toBe(true);
    expect(isNigerianPhone("+234 803 412 5590")).toBe(true);
    expect(isNigerianPhone("0803412559")).toBe(false);
    expect(isNigerianPhone("18034125590")).toBe(false);
  });
  it("checks emails loosely", () => {
    expect(isEmail("ada@gmail.com")).toBe(true);
    expect(isEmail("ada@gmail")).toBe(false);
  });
});

describe("makeId", () => {
  it("makes readable, unique references", () => {
    const ids = new Set(Array.from({ length: 2000 }, () => makeId("VLT")));
    expect(ids.size).toBe(2000);
    for (const id of ids) expect(id).toMatch(/^VLT-[2-9A-HJKMNP-Z]{6}$/);
  });
});
