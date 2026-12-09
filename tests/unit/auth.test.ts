import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/auth";
import { localPhone, toE164 } from "@/lib/validate";

describe("phone formats", () => {
  it("turns local and international numbers into one form", () => {
    expect(toE164("0803 412 5590")).toBe("+2348034125590");
    expect(toE164("+234 803 412 5590")).toBe("+2348034125590");
    expect(toE164("2348034125590")).toBe("+2348034125590");
  });
  it("shows numbers the way people write them", () => {
    expect(localPhone("+2348034125590")).toBe("0803 412 5590");
  });
});

describe("safeNext", () => {
  it("keeps same-site paths", () => expect(safeNext("/checkout")).toBe("/checkout"));
  it("refuses other sites", () => {
    expect(safeNext("//evil.example")).toBe("/account");
    expect(safeNext("https://evil.example")).toBe("/account");
    expect(safeNext(null)).toBe("/account");
  });
});
