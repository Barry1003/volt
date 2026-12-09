"use client";

import { useEffect } from "react";
import { DEFAULT_FEES, type Fees } from "./cart-math";
import { persisted } from "./persisted";
import { DEFAULT_CONTACT, type StoreContact } from "./store";

type Info = { fees: Fees; contact: StoreContact };
/** The last fees and contacts this device saw, so a returning visitor sees the right ones straight away. */
const store = persisted<Info>("volt.store.v1", { fees: DEFAULT_FEES, contact: DEFAULT_CONTACT });
let asked = false;

/** Fees and contacts, checked with the server once per visit. Defaults until the answer comes (or if accounts are off). */
function useStoreInfo(): Info {
  useEffect(() => {
    if (asked) return;
    asked = true;
    fetch("/api/store")
      .then((r) => (r.ok ? (r.json() as Promise<Info>) : null))
      .then((i) => i && store.set(i))
      .catch(() => {
        asked = false;
      });
  }, []);
  return store.use();
}

export const useFees = () => useStoreInfo().fees;
export const useContact = () => useStoreInfo().contact;
export const setFees = (fees: Fees) => store.set((i) => ({ ...i, fees }));
