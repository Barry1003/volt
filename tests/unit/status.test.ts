import { describe, expect, it } from "vitest";
import { nextOrderStatus, nextRepairStatus, orderAction, orderLabel } from "@/lib/status";

describe("order statuses", () => {
  it("moves forward one step at a time and stops at the end", () => {
    expect(nextOrderStatus("placed")).toBe("lab_check");
    expect(nextOrderStatus("out_for_delivery")).toBe("delivered");
    expect(nextOrderStatus("delivered")).toBeNull();
    expect(nextOrderStatus("returned")).toBeNull();
  });
  it("words pickup orders for the counter", () => {
    expect(orderLabel("out_for_delivery", true)).toBe("Ready for pickup");
    expect(orderAction("delivered", true)).toBe("Mark as collected");
    expect(orderLabel("placed")).toBe("New");
  });
});

describe("repair statuses", () => {
  it("runs from booked to collected", () => {
    expect(nextRepairStatus("booked")).toBe("checked_in");
    expect(nextRepairStatus("ready")).toBe("collected");
    expect(nextRepairStatus("collected")).toBeNull();
  });
});
