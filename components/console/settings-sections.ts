import type { IconName } from "@/components/icons";

/** The parts of Settings, in the order the list shows them. Each has its own page at /console/settings/<slug>. */
export const SETTINGS_SECTIONS: { slug: string; label: string; sub: string; icon: IconName }[] = [
  { slug: "homepage", label: "Homepage", sub: "Featured devices, images and labels", icon: "grid" },
  { slug: "shop-showcase", label: "Shop showcase", sub: "Choose and order featured shop products", icon: "phone" },
  { slug: "store", label: "Store", sub: "Address, opening hours, pickup", icon: "store" },
  { slug: "contact", label: "Contact", sub: "WhatsApp, phone, email, socials", icon: "chat" },
  { slug: "whatsapp", label: "WhatsApp", sub: "Order updates and complaint alerts", icon: "bell" },
  { slug: "delivery", label: "Delivery", sub: "Fees and delivery times", icon: "truck" },
  { slug: "payments", label: "Payments", sub: "Ways to pay at checkout", icon: "card" },
  { slug: "repairs", label: "Repairs", sub: "The repairs price list", icon: "wrench" },
  { slug: "products", label: "Products", sub: "Warranty and low stock", icon: "shield" },
  { slug: "access", label: "Access", sub: "Your sign-in and who else can get in", icon: "lock" },
  { slug: "appearance", label: "Appearance", sub: "Light or dark console", icon: "sun" },
];
export const settingsSection = (slug: string | undefined) => SETTINGS_SECTIONS.find((s) => s.slug === slug);
