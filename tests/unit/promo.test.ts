import { describe, expect, it } from "vitest";
import { checkPromoDraft, discountFor, normalizeCode, promoLabel, promoProblem } from "@/lib/promo";

const cart = { itemsTotal: 420_000, subtotal: 465_000, delivery: 3_500 };

describe("promo discounts", () => {
  it("takes a percentage off the devices only, up to its cap", () => {
    expect(discountFor({ code: "A", kind: "percent", value: 10, minSubtotal: 0, maxOff: null }, cart)).toBe(42_000);
    expect(discountFor({ code: "A", kind: "percent", value: 10, minSubtotal: 0, maxOff: 30_000 }, cart)).toBe(30_000);
  });
  it("takes a naira amount off, never more than the devices cost", () => {
    expect(discountFor({ code: "A", kind: "amount", value: 5_000, minSubtotal: 0, maxOff: null }, cart)).toBe(5_000);
    expect(discountFor({ code: "A", kind: "amount", value: 500_000, minSubtotal: 0, maxOff: null }, cart)).toBe(420_000);
  });
  it("makes delivery free", () => {
    expect(discountFor({ code: "A", kind: "delivery", value: 0, minSubtotal: 0, maxOff: null }, cart)).toBe(3_500);
    expect(discountFor({ code: "A", kind: "delivery", value: 0, minSubtotal: 0, maxOff: null }, { ...cart, delivery: 0 })).toBe(0);
  });
  it("gives nothing under the minimum spend", () => {
    expect(discountFor({ code: "A", kind: "amount", value: 5_000, minSubtotal: 500_000, maxOff: null }, cart)).toBe(0);
  });
  it("describes itself", () => {
    expect(promoLabel({ kind: "percent", value: 10, maxOff: 50_000 })).toBe("10% off, up to ₦50,000");
    expect(promoLabel({ kind: "delivery", value: 0, maxOff: null })).toBe("Free delivery");
  });
});

describe("promo rules", () => {
  const row = { active: true, startsAt: null, endsAt: null, uses: 0, maxUses: null, minSubtotal: 0 };
  const now = new Date("2026-12-09T12:00:00Z");
  it("says why a code can't be used", () => {
    expect(promoProblem(row, now)).toBeNull();
    expect(promoProblem({ ...row, active: false }, now)).toMatch(/isn’t running/);
    expect(promoProblem({ ...row, endsAt: new Date("2026-12-09T11:00:00Z") }, now)).toMatch(/ended/);
    expect(promoProblem({ ...row, startsAt: new Date("2026-12-10T00:00:00Z") }, now)).toMatch(/started/);
    expect(promoProblem({ ...row, uses: 5, maxUses: 5 }, now)).toMatch(/used up/);
    expect(promoProblem({ ...row, minSubtotal: 500_000 }, now, 100_000)).toMatch(/₦500,000/);
  });
  it("normalises codes", () => expect(normalizeCode(" volt 10 ")).toBe("VOLT10"));
  it("checks a new code", () => {
    const ok = { code: "VOLT10", kind: "percent", value: 10, minSubtotal: 0, maxOff: null, maxUses: null, endsOn: null };
    expect(checkPromoDraft(ok)).toEqual({});
    expect(checkPromoDraft({ ...ok, value: 80 }).value).toBeTruthy();
    expect(checkPromoDraft({ ...ok, code: "a!" }).code).toBeTruthy();
    expect(checkPromoDraft({ ...ok, kind: "amount", value: 100 }).value).toBeTruthy();
    expect(checkPromoDraft({ ...ok, kind: "delivery", value: 0 })).toEqual({});
    expect(checkPromoDraft({ ...ok, maxUses: 0 }).maxUses).toBeTruthy();
  });
});
