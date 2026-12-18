// Submits volt's WhatsApp message templates (lib/whatsapp-templates.ts) to Meta for approval, and lists their status.
// Usage: WHATSAPP_TOKEN=... WHATSAPP_BUSINESS_ACCOUNT_ID=... npm run whatsapp:templates
// Safe to run again: templates that already exist are left alone and their status is shown.
import { TEMPLATE_LANGUAGE, TEMPLATES } from "../lib/whatsapp-templates.ts";

const token = process.env.WHATSAPP_TOKEN;
const waba = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID;
const version = process.env.WHATSAPP_API_VERSION || "v26.0";
if (!token || !waba) {
  console.error("Set WHATSAPP_TOKEN and WHATSAPP_BUSINESS_ACCOUNT_ID first (see docs/whatsapp.md).");
  process.exit(1);
}
const api = `https://graph.facebook.com/${version}/${waba}/message_templates`;
const auth = { Authorization: `Bearer ${token}` };

const existing = await fetch(`${api}?fields=name,status,language&limit=200`, { headers: auth }).then((r) => r.json());
if (existing.error) {
  console.error(`Meta said: ${existing.error.message}`);
  process.exit(1);
}
const have = new Map<string, string>((existing.data ?? []).filter((t: { language: string }) => t.language === TEMPLATE_LANGUAGE).map((t: { name: string; status: string }) => [t.name, t.status]));

let failed = false;
for (const [name, t] of Object.entries(TEMPLATES)) {
  if (have.has(name)) {
    console.log(`${name}: already there, ${have.get(name)}`);
    continue;
  }
  const res = await fetch(api, {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({
      name,
      language: TEMPLATE_LANGUAGE,
      category: "UTILITY",
      components: [{ type: "BODY", text: t.body, example: { body_text: [t.example] } }],
    }),
  }).then((r) => r.json());
  if (res.error) {
    failed = true;
    console.error(`${name}: refused. ${res.error.error_user_msg ?? res.error.message}`);
  } else console.log(`${name}: submitted, ${res.status ?? "PENDING"}`);
}
console.log("\nMeta usually reviews templates within minutes, at most a day. Run this again to see where they are.");
if (failed) process.exit(1);
