"use client";

import { useEffect, useRef } from "react";
import { useSession } from "@/lib/auth";
import { cartStore, type CartItem } from "@/lib/cart";
import { fetchServerCart, mergeCarts, pushCart } from "@/lib/cart-sync";

export function CartSync() {
  const { user } = useSession();
  const userId = user?.id;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!userId) return;
    let live = true;
    let pushing = false;

    const debouncedPush = (items: CartItem[]) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        if (!live || pushing) return;
        pushing = true;
        pushCart(items).finally(() => { pushing = false; });
      }, 1500);
    };

    fetchServerCart().then((serverItems) => {
      if (!live) return;
      const local = cartStore.get();
      const merged = mergeCarts(local, serverItems);
      if (merged.length !== local.length || JSON.stringify(merged) !== JSON.stringify(local)) {
        cartStore.set(merged);
      }
      if (merged.length && JSON.stringify(merged) !== JSON.stringify(serverItems)) {
        pushCart(merged);
      }
    });

    const unsubscribe = cartStore.subscribe(() => {
      debouncedPush(cartStore.get());
    });

    return () => {
      live = false;
      unsubscribe();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [userId]);

  return null;
}
