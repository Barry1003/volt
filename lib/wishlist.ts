"use client";

import { useCallback } from "react";
import { persisted } from "./persisted";

const NONE: string[] = [];
/** Exported for components/AccountSync.tsx, which keeps it in step with the signed-in account. */
export const savedStore = persisted<string[]>("volt.saved.v1", NONE);
const store = savedStore;

/** Saved products (the heart), kept on this device and, when signed in, on the account. */
export function useWishlist() {
  const slugs = store.use();
  const toggle = useCallback((slug: string, on?: boolean) => {
    store.set((prev) => {
      const has = prev.includes(slug);
      const want = on ?? !has;
      if (want === has) return prev;
      return want ? [...prev, slug] : prev.filter((s) => s !== slug);
    });
  }, []);
  const has = useCallback((slug: string) => slugs.includes(slug), [slugs]);
  return { slugs, has, toggle };
}
