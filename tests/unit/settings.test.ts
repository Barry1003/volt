import { describe, expect, it } from "vitest";
import { checkFees } from "@/lib/settings";
import { checkContact, complaintText, whatsappLink } from "@/lib/store";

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

describe("store contact", () => {
  const empty = { whatsapp: "", phone: "", email: "", address: "", instagram: "", x: "", tiktok: "", youtube: "", facebook: "" };

  it("stores numbers in +234 form and socials as handles", () => {
    const { contact, errors } = checkContact({
      ...empty,
      whatsapp: "0803 412 5590",
      instagram: "https://www.instagram.com/volt.lagos/",
      x: "@voltlagos",
      tiktok: "tiktok.com/@volt.lagos",
      youtube: "https://youtube.com/@volt.lagos",
    });
    expect(errors).toEqual({});
    expect(contact.whatsapp).toBe("+2348034125590");
    expect(contact.instagram).toBe("volt.lagos");
    expect(contact.x).toBe("voltlagos");
    expect(contact.tiktok).toBe("volt.lagos");
    expect(contact.youtube).toBe("volt.lagos");
    expect(contact.email).toBeNull();
  });

  it("names the field that is wrong", () => {
    const { errors } = checkContact({ ...empty, phone: "12345", email: "nope", facebook: "has spaces in it" });
    expect(errors.phone).toMatch(/11-digit/);
    expect(errors.email).toMatch(/email address/);
    expect(errors.facebook).toMatch(/Facebook/);
  });

  it("opens WhatsApp with the order number typed in", () => {
    expect(whatsappLink("+2348034125590", complaintText("VLT-AB12"))).toBe(
      "https://wa.me/2348034125590?text=Hi%20volt%2C%20I%20have%20a%20problem%20with%20my%20order%20VLT-AB12.",
    );
  });
});
