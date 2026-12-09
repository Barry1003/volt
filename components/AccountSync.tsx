"use client";

import { useEffect } from "react";
import { useSession } from "@/lib/auth";
import { savedStore } from "@/lib/wishlist";

/**
 * Keeps saved items in step with the signed-in account: on sign-in, the account's list and this device's
 * list are merged; after that, every change on this device is sent up. Signed out, nothing is sent.
 */
export function AccountSync() {
  const { user } = useSession();
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    let live = true;
    let sent = "";
    const push = (slugs: string[]) => {
      const key = JSON.stringify(slugs);
      if (key === sent) return;
      sent = key;
      fetch("/api/saved", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ slugs }) }).catch(() => {
        sent = "";
      });
    };
    let unsubscribe = () => {};
    fetch("/api/saved")
      .then((r) => (r.ok ? r.json() : { slugs: [] }))
      .then(({ slugs }: { slugs: string[] }) => {
        if (!live) return;
        const merged = [...new Set([...slugs, ...savedStore.get()])];
        sent = JSON.stringify(slugs);
        savedStore.set(merged);
        push(merged);
        unsubscribe = savedStore.subscribe(() => push(savedStore.get()));
      })
      .catch(() => {});
    return () => {
      live = false;
      unsubscribe();
    };
  }, [userId]);

  return null;
}
