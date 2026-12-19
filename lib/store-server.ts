import "server-only";
import { accountsEnabled, getDb } from "@/db";
import { safeRead } from "./stock";
import { DEFAULT_FEES, type Fees } from "./cart-math";
import { DEFAULT_CONTACT, type StoreContact } from "./store";
import { DEFAULT_SHOP_HERO_SLUGS } from "./shop-hero";

export type StoreInfo = { fees: Fees; contact: StoreContact; shopHeroSlugs: string[] };

/** Delivery fees and contact details as staff last saved them, or the defaults. */
export async function getStoreInfo(): Promise<StoreInfo> {
  if (!accountsEnabled) return { fees: DEFAULT_FEES, contact: DEFAULT_CONTACT, shopHeroSlugs: DEFAULT_SHOP_HERO_SLUGS };
  const r = await safeRead("storeSettings", null, async () => (await getDb()).storeSettings.findUnique({ where: { id: 1 } }));
  if (!r) return { fees: DEFAULT_FEES, contact: DEFAULT_CONTACT, shopHeroSlugs: DEFAULT_SHOP_HERO_SLUGS };
  return {
    fees: { standard: r.standardFee, express: r.expressFee, freeFrom: r.freeDeliveryFrom },
    contact: { whatsapp: r.whatsapp, phone: r.phone, email: r.email, address: r.address, instagram: r.instagram, x: r.x, tiktok: r.tiktok, youtube: r.youtube, facebook: r.facebook },
    shopHeroSlugs: r.shopHeroSlugs.length ? r.shopHeroSlugs : DEFAULT_SHOP_HERO_SLUGS,
  };
}

export const getFees = async () => (await getStoreInfo()).fees;
