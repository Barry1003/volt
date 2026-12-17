"use client";

import type { Promo } from "./promo";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { addItem, CartItem, NewItem, setQty as setLineQty, Speed, totals } from "./cart-math";
import { persisted, useIsClient } from "./persisted";

export type { CartItem } from "./cart-math";

export type Order = {
  id: string;
  name: string;
  email: string;
  phone: string;
  area: string;
  street?: string;
  state?: string;
  placedAt?: string;
  speed: Speed;
  method: "card" | "transfer" | "cod";
  items: CartItem[];
  subtotal: number;
  delivery: number;
  /** Promo code used, and what it took off (orders before promo codes have neither). */
  promoCode?: string | null;
  discount?: number;
  total: number;
};

type CartCtx = {
  items: CartItem[];
  count: number;
  itemsTotal: number;
  careTotal: number;
  subtotal: number;
  ready: boolean;
  add: (item: NewItem, opts?: { silent?: boolean }) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  toggleCare: (id: string, on: boolean) => void;
  clear: () => void;
  lastAdded: CartItem | null;
  drawerOpen: boolean;
  /** Opens the added-to-cart drawer, e.g. once a fly-to-cart animation lands. */
  openDrawer: () => void;
  closeDrawer: () => void;
  /** The most recent order. */
  order: Order | null;
  /** Every order placed on this device, newest first. */
  orders: Order[];
  getOrder: (id: string) => Order | null;
  saveOrder: (o: Order) => void;
  /** The promo code applied in the cart, kept until an order uses it or it is removed. */
  promo: Promo | null;
  setPromo: (p: Promo | null) => void;
};

const Ctx = createContext<CartCtx | null>(null);

const NO_ITEMS: CartItem[] = [];
const NO_ORDERS: Order[] = [];

export const cartStore = persisted<CartItem[]>("volt.cart.v1", NO_ITEMS);
const promoStore = persisted<Promo | null>("volt.promo.v1", null);
/** v1 kept a single order; v2 keeps them all. Read v1 once so earlier orders still open. */
const orderStore = persisted<Order[]>("volt.orders.v2", NO_ORDERS, () => {
  try {
    const raw = window.localStorage.getItem("volt.order.v1");
    return raw ? [JSON.parse(raw) as Order] : NO_ORDERS;
  } catch {
    return NO_ORDERS;
  }
});

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = cartStore.use();
  const orders = orderStore.use();
  const promo = promoStore.use();
  const setPromo = useCallback((p: Promo | null) => promoStore.set(p), []);
  const ready = useIsClient();
  const [lastAdded, setLastAdded] = useState<CartItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const add: CartCtx["add"] = useCallback((input, opts) => {
    const { items: next, added } = addItem(cartStore.get(), input);
    cartStore.set(next);
    setLastAdded(added);
    if (!opts?.silent) setDrawerOpen(true);
  }, []);
  const setQty = useCallback((id: string, qty: number) => cartStore.set((prev) => setLineQty(prev, id, qty)), []);
  const remove = useCallback((id: string) => cartStore.set((prev) => prev.filter((i) => i.id !== id)), []);
  const toggleCare = useCallback(
    (id: string, on: boolean) => cartStore.set((prev) => prev.map((i) => (i.id === id ? { ...i, care: on } : i))),
    [],
  );
  const clear = useCallback(() => cartStore.set([]), []);
  const saveOrder = useCallback((o: Order) => orderStore.set((prev) => [o, ...prev.filter((x) => x.id !== o.id)].slice(0, 50)), []);
  const getOrder = useCallback((id: string) => orders.find((o) => o.id === id) ?? null, [orders]);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const openDrawer = useCallback(() => setDrawerOpen(true), []);

  const value = useMemo<CartCtx>(
    () => ({
      items,
      ...totals(items),
      ready,
      add,
      setQty,
      remove,
      toggleCare,
      clear,
      lastAdded,
      drawerOpen,
      openDrawer,
      closeDrawer,
      order: orders[0] ?? null,
      orders,
      getOrder,
      saveOrder,
      promo,
      setPromo,
    }),
    [items, ready, add, setQty, remove, toggleCare, clear, lastAdded, drawerOpen, openDrawer, closeDrawer, orders, getOrder, saveOrder, promo, setPromo],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCart must be used inside CartProvider");
  return v;
}
