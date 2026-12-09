import { describe, expect, it } from "vitest";
import { checkFees } from "@/lib/settings";

describe("delivery fee settings", () => {
  it("accepts whole naira within bounds, including free delivery", () => {
    expect(checkFees({ standard: 3_500, express: 5_000, freeFrom: 500_000 })).toEqual({});
    expect(checkFees({ standard: 0, express: 0, freeFrom: 1_000 })).toEqual({});
  });

  it("names the field and how to fix it", () => {
    const e = checkFees({ standard: NaN, express: 1.5, freeFrom: 500 });
    expect(e.standard).toBe("Enter an amount for standard delivery.");
    expect(e.express).toMatch(/whole naira from ₦0 to ₦200,000/);
    expect(e.freeFrom).toMatch(/from ₦1,000/);
  });
});
