import type { Fees } from "./cart-math";
import type { DeliveryTimes, Hours, Payments, RepairItem, Warranty } from "./shop-settings";
import type { StoreContact } from "./store";

/** What the owner sets in Console > Settings, as the shop reads it. */
export type StoreInfo = {
  fees: Fees;
  contact: StoreContact;
  hours: Hours;
  pickup: boolean;
  delivery: DeliveryTimes;
  payments: Payments;
  warranty: Warranty;
  lowStock: number;
  repairs: RepairItem[];
  shopHeroSlugs: string[];
};
