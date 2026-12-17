"use client";

import type { CartItem } from "./cart-math";
import { lineId } from "./cart-math";

const CART_API = "/api/cart";

export async function fetchServerCart(): Promise<CartItem[]> {
  try {
    const res = await fetch(CART_API, { credentials: "include" });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.items) ? data.items : [];
  } catch {
    return [];
  }
}

export async function pushCart(items: CartItem[]): Promise<boolean> {
  try {
    const res = await fetch(CART_API, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function mergeCarts(local: CartItem[], server: CartItem[]): CartItem[] {
  if (!server.length) return local;
  if (!local.length) return server;
  const map = new Map<string, CartItem>();
  for (const item of server) map.set(item.id ?? lineId(item), item);
  for (const item of local) map.set(item.id ?? lineId(item), item);
  return [...map.values()];
}
