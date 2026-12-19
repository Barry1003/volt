"use client";

import { useEffect } from "react";
import { DEFAULT_FEES, type Fees } from "./cart-math";
import { persisted } from "./persisted";
import { DEFAULT_HOURS, DEFAULT_LOW_STOCK, DEFAULT_PAYMENTS, DEFAULT_REPAIRS, DEFAULT_TIMES, DEFAULT_WARRANTY } from "./shop-settings";
import { DEFAULT_CONTACT } from "./store";
import type { StoreInfo } from "./store-info-types";
import { DEFAULT_SHOP_HERO_SLUGS } from "./shop-hero";

const DEFAULTS: StoreInfo = {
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
/** The last settings this device saw, so a returning visitor sees the right ones straight away. */
const store = persisted<StoreInfo>("volt.store.v2", DEFAULTS);
let asked = false;

/** The shop's settings, checked with the server once per visit. Defaults until the answer comes (or if accounts are off). */
export function useStoreInfo(): StoreInfo {
  useEffect(() => {
    if (asked) return;
    asked = true;
    fetch("/api/store")
      .then((r) => (r.ok ? (r.json() as Promise<StoreInfo>) : null))
      .then((i) => i && store.set({ ...DEFAULTS, ...i }))
      .catch(() => {
        asked = false;
      });
  }, []);
  return store.use();
}

export const useFees = () => useStoreInfo().fees;
export const useContact = () => useStoreInfo().contact;
export const setFees = (fees: Fees) => store.set((i) => ({ ...i, fees }));
/** Checkout learned newer settings from the server (it refused an order): use them from now on. */
export const setStoreInfo = (i: Partial<StoreInfo>) => store.set((prev) => ({ ...prev, ...i }));
