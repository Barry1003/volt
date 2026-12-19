import "server-only";
import { accountsEnabled, getDb } from "@/db";
import { safeRead } from "./stock";
import { DEFAULT_FEES } from "./cart-math";
import { DEFAULT_CONTACT } from "./store";
import { DEFAULT_HOURS, DEFAULT_LOW_STOCK, DEFAULT_PAYMENTS, DEFAULT_REPAIRS, DEFAULT_TIMES, DEFAULT_WARRANTY, type RepairItem } from "./shop-settings";
import type { StoreInfo } from "./store-info-types";
import { DEFAULT_SHOP_HERO_SLUGS } from "./shop-hero";

export type { StoreInfo } from "./store-info-types";

export const DEFAULT_INFO: StoreInfo = {
  fees: DEFAULT_FEES,
  contact: DEFAULT_CONTACT,
  hours: DEFAULT_HOURS,
  pickup: true,
  delivery: DEFAULT_TIMES,
  payments: DEFAULT_PAYMENTS,
  warranty: DEFAULT_WARRANTY,
  lowStock: DEFAULT_LOW_STOCK,
  repairs: DEFAULT_REPAIRS,
  shopHeroSlugs: DEFAULT_SHOP_HERO_SLUGS,
};

/** Everything the owner sets in Console > Settings, as last saved, or the defaults. */
export async function getStoreInfo(): Promise<StoreInfo> {
  if (!accountsEnabled) return DEFAULT_INFO;
  const r = await safeRead("storeSettings", null, async () => (await getDb()).storeSettings.findUnique({ where: { id: 1 } }));
  if (!r) return DEFAULT_INFO;
  return {
    fees: { standard: r.standardFee, express: r.expressFee, freeFrom: r.freeDeliveryFrom },
    contact: { whatsapp: r.whatsapp, phone: r.phone, email: r.email, address: r.address, instagram: r.instagram, x: r.x, tiktok: r.tiktok, youtube: r.youtube, facebook: r.facebook },
    hours: { opensAt: r.opensAt, closesAt: r.closesAt, closedDays: r.closedDays ?? [] },
    pickup: r.pickup,
    delivery: { cutoff: r.orderCutoff, expressCutoff: r.expressCutoff, dispatch: r.dispatchHour, express: r.expressOn },
    payments: { card: r.payCard, transfer: r.payTransfer, cod: r.payCod, codMax: r.codMax },
    warranty: { newMonths: r.warrantyNew, usedMonths: r.warrantyUsed },
    lowStock: r.lowStock,
    repairs: Array.isArray(r.repairs) ? (r.repairs as RepairItem[]) : DEFAULT_REPAIRS,
    shopHeroSlugs: r.shopHeroSlugs.length ? r.shopHeroSlugs : DEFAULT_SHOP_HERO_SLUGS,
  };
}

export const getFees = async () => (await getStoreInfo()).fees;
export const getLowStock = async () => (await getStoreInfo()).lowStock;
