import { describe, expect, it } from "vitest";
import { dayKeyLabel, lagosClock, lagosDayKey, lagosStartOfDay, lagosWhen } from "@/lib/lagos";

describe("Lagos time", () => {
  it("rolls the day at Lagos midnight, not UTC", () => {
    expect(lagosDayKey(new Date("2026-12-09T23:30:00Z"))).toBe("2026-12-10");
    expect(lagosStartOfDay(new Date("2026-12-09T23:30:00Z")).toISOString()).toBe("2026-12-09T23:00:00.000Z");
  });
  it("formats clock times and relative days", () => {
    expect(lagosClock(new Date("2026-12-09T09:05:00Z"))).toBe("10:05am");
    const now = new Date("2026-12-09T12:00:00Z");
    expect(lagosWhen(new Date("2026-12-09T08:00:00Z"), now)).toBe("Today, 9:00am");
    expect(lagosWhen(new Date("2026-12-08T15:00:00Z"), now)).toBe("Yesterday, 4:00pm");
    expect(dayKeyLabel("2026-12-09")).toBe("Wed 9 Dec");
  });
});
