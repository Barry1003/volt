"use client";

import { useEffect } from "react";
import { DEFAULT_FEES, type Fees } from "./cart-math";
import { persisted } from "./persisted";

/** The last delivery fees this device saw, so a returning visitor sees the right ones straight away. */
const feesStore = persisted<Fees>("volt.fees.v1", DEFAULT_FEES);
let asked = false;

/** Delivery fees, checked with the server once per visit. Defaults until the answer comes (or if accounts are off). */
export function useFees(): Fees {
  useEffect(() => {
    if (asked) return;
    asked = true;
    fetch("/api/fees")
      .then((r) => (r.ok ? (r.json() as Promise<Fees>) : null))
      .then((f) => f && setFees(f))
      .catch(() => {
        asked = false;
      });
  }, []);
  return feesStore.use();
}

export const setFees = (f: Fees) => feesStore.set(f);
