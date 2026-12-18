import { describe, expect, it } from "vitest";
import { checkComplaint, checkNotify, complaintSubject, DEFAULT_NOTIFY, readNotify, replyAbout } from "@/lib/complaints";
import { fillTemplate, paramCount, TEMPLATES, templateValue, type TemplateName } from "@/lib/whatsapp-templates";
import { inWindow, parseWebhook, receiptMovesOn } from "@/lib/whatsapp-webhook";

const draft = { name: "Ada Obi", phone: "0803 412 5590", email: "", topic: "order", refId: "vlt-7kq2mx", message: "The screen has a scratch on it." };

describe("complaints", () => {
  it("accepts a good complaint and cleans it", () => {
    const { errors, clean } = checkComplaint(draft);
    expect(errors).toEqual({});
    expect(clean).toEqual({ name: "Ada Obi", phone: "+2348034125590", email: null, topic: "order", refId: "VLT-7KQ2MX", message: "The screen has a scratch on it." });
  });

  it("says what to fix", () => {
    const { errors, clean } = checkComplaint({ ...draft, name: " ", phone: "123", topic: "x", refId: "nope", message: "bad", email: "a@" });
    expect(clean).toBeNull();
    expect(Object.keys(errors).sort()).toEqual(["email", "message", "name", "phone", "refId", "topic"]);
  });

  it("names what it's about", () => {
    expect(complaintSubject({ topic: "order", refId: "VLT-7KQ2MX" })).toBe("Order VLT-7KQ2MX");
    expect(complaintSubject({ topic: "repair", refId: "REP-7KQ2MX" })).toBe("Repair REP-7KQ2MX");
    expect(complaintSubject({ topic: "whatsapp", refId: null })).toBe("WhatsApp message");
    expect(replyAbout({ topic: "delivery", refId: null })).toBe("your message");
  });
});

describe("WhatsApp settings", () => {
  it("fills gaps with the defaults", () => {
    expect(readNotify(null)).toEqual(DEFAULT_NOTIFY);
    expect(readNotify({ placed: false, alertTo: "+2348034125590" })).toEqual({ ...DEFAULT_NOTIFY, placed: false, alertTo: "+2348034125590" });
  });

  it("checks the alert number", () => {
    expect(checkNotify({ ...DEFAULT_NOTIFY, alertTo: "12345" }).errors.alertTo).toBeTruthy();
    expect(checkNotify({ ...DEFAULT_NOTIFY, alertTo: "" }).errors).toEqual({});
    expect(checkNotify({ ...DEFAULT_NOTIFY, alertTo: "0803 412 5590" }).clean.alertTo).toBe("+2348034125590");
  });
});

describe("templates", () => {
  it("each example fills every value", () => {
    for (const [name, t] of Object.entries(TEMPLATES)) {
      expect(t.example.length, name).toBe(paramCount(name as TemplateName));
      expect(fillTemplate(name as TemplateName, t.example)).not.toMatch(/\{\{/);
      // Meta's rules: lowercase letters, digits and underscores; a body can't start or end with a value.
      expect(name).toMatch(/^[a-z0-9_]{1,512}$/);
      expect(t.body).not.toMatch(/^\{\{|\}\}$/);
    }
  });

  it("flattens values WhatsApp would refuse", () => {
    expect(templateValue("line one\n\nline   two\t")).toBe("line one line two");
    expect(templateValue("")).toBe("-");
    expect(templateValue("x".repeat(400), 10)).toHaveLength(10);
  });
});

describe("webhook", () => {
  const body = {
    object: "whatsapp_business_account",
    entry: [
      {
        changes: [
          {
            field: "messages",
            value: {
              metadata: { phone_number_id: "111" },
              contacts: [{ wa_id: "2348034125590", profile: { name: "Ada" } }],
              messages: [
                { id: "wamid.A", from: "2348034125590", timestamp: "1766000000", type: "text", text: { body: "Where is VLT-7KQ2MX?" } },
                { id: "wamid.B", from: "2348034125590", timestamp: "1766000060", type: "image", image: { caption: "the scratch" } },
              ],
              statuses: [
                { id: "wamid.C", status: "read" },
                { id: "wamid.D", status: "failed", errors: [{ title: "Re-engagement", error_data: { details: "More than 24 hours" } }] },
                { id: "wamid.E", status: "deleted" },
              ],
            },
          },
        ],
      },
    ],
  };

  it("reads messages and receipts", () => {
    const { inbound, receipts } = parseWebhook(body, "111");
    expect(inbound).toEqual([
      { waId: "wamid.A", from: "+2348034125590", name: "Ada", text: "Where is VLT-7KQ2MX?", at: new Date(1766000000 * 1000) },
      { waId: "wamid.B", from: "+2348034125590", name: "Ada", text: "[Photo] the scratch", at: new Date(1766000060 * 1000) },
    ]);
    expect(receipts).toEqual([
      { waId: "wamid.C", status: "read", error: null },
      { waId: "wamid.D", status: "failed", error: "More than 24 hours" },
    ]);
  });

  it("ignores other numbers and other payloads", () => {
    expect(parseWebhook(body, "222").inbound).toEqual([]);
    expect(parseWebhook({ object: "page" }).inbound).toEqual([]);
    expect(parseWebhook(null).receipts).toEqual([]);
  });

  it("never moves a receipt backwards", () => {
    expect(receiptMovesOn(null, "sent")).toBe(true);
    expect(receiptMovesOn("read", "delivered")).toBe(false);
    expect(receiptMovesOn("delivered", "read")).toBe(true);
  });

  it("knows the 24-hour window", () => {
    const now = new Date("2026-12-18T12:00:00Z");
    expect(inWindow(null, now)).toBe(false);
    expect(inWindow(new Date("2026-12-18T00:00:00Z"), now)).toBe(true);
    expect(inWindow(new Date("2026-12-17T11:00:00Z"), now)).toBe(false);
  });
});
