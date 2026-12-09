"use client";

import { useCallback } from "react";
import { persisted } from "./persisted";

const NONE: string[] = [];
const store = persisted<string[]>("volt.saved.v1", NONE);

/** Saved products (the heart), kept on this device. */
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
