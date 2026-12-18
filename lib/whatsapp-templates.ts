/**
 * The WhatsApp message templates volt sends. WhatsApp only lets a business message someone first with a
 * template that Meta has approved, so each one here must be added to the WhatsApp Business account,
 * word for word, before it can be used: `npm run whatsapp:templates` does that (see docs/whatsapp.md).
 *
 * {{1}}, {{2}}… are filled in per message, in the order of `params`. Meta refuses a body that starts or ends with one.
 */

export type TemplateName = keyof typeof TEMPLATES;

type Template = {
  /** What it's for, for the setup page and the console. */
  about: string;
  /** Who gets it. */
  to: "customer" | "owner";
  body: string;
  /** One sample value per {{n}}: Meta asks for these when the template is submitted. */
  example: string[];
};

export const TEMPLATE_LANGUAGE = "en";

export const TEMPLATES = {
  volt_order_placed: {
    about: "Order placed",
    to: "customer",
    body: "Hi {{1}}, thanks for your volt. order {{2}} ({{3}}). You can see it at {{4}} and we'll message you here when it's on its way.",
    example: ["Ada", "VLT-7KQ2MX", "iPhone 15 Pro Max", "https://voltt.store/order/VLT-7KQ2MX"],
  },
  volt_order_on_the_way: {
    about: "Out for delivery",
    to: "customer",
    body: "Your volt. order {{1}} is on its way with {{2}}. Track it at {{3}} and give the rider your delivery code {{4}} when they arrive.",
    example: ["VLT-7KQ2MX", "Tunde", "https://voltt.store/order/VLT-7KQ2MX/track", "4821"],
  },
  volt_order_ready: {
    about: "Ready for pickup",
    to: "customer",
    body: "Your volt. order {{1}} is ready for pickup at {{2}}. Bring this message or the order number when you come.",
    example: ["VLT-7KQ2MX", "21 Ikorodu Road, Lagos"],
  },
  volt_order_delivered: {
    about: "Delivered or collected",
    to: "customer",
    body: "Your volt. order {{1}} has been delivered. Enjoy it! If anything is wrong, reply to this message and we'll help.",
    example: ["VLT-7KQ2MX"],
  },
  volt_complaint_reply: {
    about: "Reply to a complaint (when the customer hasn't messaged in 24 hours)",
    to: "customer",
    body: "Hi {{1}}, volt. replied about {{2}}: \"{{3}}\" Reply to this message to answer us.",
    example: ["Ada", "your order VLT-7KQ2MX", "We've booked a pickup for tomorrow morning."],
  },
  volt_new_complaint: {
    about: "New complaint alert to you",
    to: "owner",
    body: "New complaint from {{1}} ({{2}}): \"{{3}}\" Open {{4}} to reply.",
    example: ["Ada Obi", "Order VLT-7KQ2MX", "The screen has a scratch on the left side.", "https://voltt.store/console/complaints?open=CMP-4KX9QP"],
  },
} as const satisfies Record<string, Template>;

/**
 * WhatsApp refuses template values with new lines, tabs or more than four spaces in a row, and caps their length.
 * Long values are cut with an ellipsis.
 */
export function templateValue(s: string, max = 300): string {
  const flat = s.replace(/[\r\n\t]+/g, " ").replace(/ {2,}/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max - 1).trimEnd()}…` : flat || "-";
}

/** The body with the values put in: what the customer reads, for the console's log. */
export function fillTemplate(name: TemplateName, params: string[]): string {
  return TEMPLATES[name].body.replace(/\{\{(\d+)\}\}/g, (_, n) => params[Number(n) - 1] ?? "");
}

/** How many {{n}} a template has. */
export const paramCount = (name: TemplateName) => new Set(TEMPLATES[name].body.match(/\{\{\d+\}\}/g)).size;
