import { STORE_ADDRESS } from "./data";
import { isEmail, isNigerianPhone, localPhone, toE164 } from "./validate";

/** How customers reach the store. Phones are kept as +234…; socials as bare handles. */
export type StoreContact = {
  whatsapp: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  instagram: string | null;
  x: string | null;
  tiktok: string | null;
  youtube: string | null;
  facebook: string | null;
};

export const DEFAULT_CONTACT: StoreContact = {
  whatsapp: null,
  phone: null,
  email: "zaadng@gmail.com",
  address: `${STORE_ADDRESS}, Lagos`,
  instagram: "zaad.ng",
  x: "zaadng",
  tiktok: "zaadng",
  youtube: "zaadng",
  facebook: "zaadng",
};

export const SOCIALS = [
  { key: "facebook", label: "Facebook", url: (h: string) => `https://facebook.com/${h}` },
  { key: "instagram", label: "Instagram", url: (h: string) => `https://instagram.com/${h}` },
  { key: "tiktok", label: "TikTok", url: (h: string) => `https://www.tiktok.com/@${h}` },
  { key: "youtube", label: "YouTube", url: (h: string) => `https://youtube.com/@${h}` },
  { key: "x", label: "X", url: (h: string) => `https://x.com/${h}` },
] as const;
export type SocialKey = (typeof SOCIALS)[number]["key"];

/** "@volt.ng", "instagram.com/volt.ng/" or "https://x.com/voltng" → the bare handle. */
export function normalizeHandle(input: string): string {
  let t = input.trim();
  t = t.replace(/^https?:\/\//i, "").replace(/^(www\.|m\.)/i, "");
  t = t.replace(/^(instagram\.com|x\.com|twitter\.com|tiktok\.com|youtube\.com|facebook\.com|fb\.com)\//i, "");
  t = t.replace(/^@/, "").split(/[/?#]/)[0];
  return t;
}
const HANDLE = /^[A-Za-z0-9._-]{1,50}$/;

/** A WhatsApp chat with the store, with the first message typed in. */
export const whatsappLink = (e164: string, text: string) => `https://wa.me/${e164.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;

/** The message a complaint starts with. */
export const complaintText = (ref?: string, kind: "order" | "repair" = "order") =>
  ref ? `Hi volt, I have a problem with my ${kind === "repair" ? "repair booking" : "order"} ${ref}.` : "Hi volt, I need help with something.";

export type ContactDraft = Record<keyof StoreContact, string>;
export type ContactErrors = Partial<Record<keyof StoreContact, string>>;

/** Checks what staff typed and turns it into what is stored. Empty fields are cleared. */
export function checkContact(d: ContactDraft): { contact: StoreContact; errors: ContactErrors } {
  const errors: ContactErrors = {};
  const blank = (s: string) => !s.trim();
  const phone = (k: "whatsapp" | "phone", name: string) => {
    if (blank(d[k])) return null;
    if (!isNigerianPhone(d[k])) {
      errors[k] = `Enter the ${name} as an 11-digit number, like 0803 412 5590.`;
      return null;
    }
    return toE164(d[k]);
  };
  const contact: StoreContact = {
    whatsapp: phone("whatsapp", "WhatsApp number"),
    phone: phone("phone", "phone number"),
    email: blank(d.email) ? null : d.email.trim(),
    address: blank(d.address) ? null : d.address.trim().slice(0, 200),
    instagram: null,
    x: null,
    tiktok: null,
    youtube: null,
    facebook: null,
  };
  if (contact.email && !isEmail(contact.email)) errors.email = "Enter an email address, like hello@volt.ng.";
  for (const s of SOCIALS) {
    if (blank(d[s.key])) continue;
    const h = normalizeHandle(d[s.key]);
    if (!HANDLE.test(h)) errors[s.key] = `Enter the ${s.label} name, like @volt.ng, or paste the profile link.`;
    else contact[s.key] = h;
  }
  return { contact, errors };
}

/** What a stored contact looks like in a form. */
export const contactDraft = (c: StoreContact): ContactDraft => ({
  whatsapp: c.whatsapp ? localPhone(c.whatsapp) : "",
  phone: c.phone ? localPhone(c.phone) : "",
  email: c.email ?? "",
  address: c.address ?? "",
  instagram: c.instagram ? `@${c.instagram}` : "",
  x: c.x ? `@${c.x}` : "",
  tiktok: c.tiktok ? `@${c.tiktok}` : "",
  youtube: c.youtube ? `@${c.youtube}` : "",
  facebook: c.facebook ?? "",
});
