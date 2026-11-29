"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { careFor, Kind } from "./data";

export type CartItem = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  kind: Kind;
  variant: string;
  grade: string;
  price: number;
  qty: number;
  image: string;
  care: boolean;
};

export type Order = {
  id: string;
  name: string;
  email: string;
  phone: string;
  area: string;
  street?: string;
  placedAt?: string;
  speed: "standard" | "express" | "pickup";
  method: "card" | "transfer" | "cod";
  items: CartItem[];
  subtotal: number;
  delivery: number;
  total: number;
};

type CartCtx = {
  items: CartItem[];
  count: number;
  itemsTotal: number;
  careTotal: number;
  subtotal: number;
  ready: boolean;
  add: (item: Omit<CartItem, "id" | "qty"> & { qty?: number }, opts?: { silent?: boolean }) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  toggleCare: (id: string, on: boolean) => void;
  clear: () => void;
  lastAdded: CartItem | null;
  drawerOpen: boolean;
  closeDrawer: () => void;
  order: Order | null;
  saveOrder: (o: Order) => void;
};

const Ctx = createContext<CartCtx | null>(null);

const CART_KEY = "volt.cart.v1";
const ORDER_KEY = "volt.order.v1";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: keep working in memory */
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [order, setOrder] = useState<Order | null>(null);
  const [ready, setReady] = useState(false);
  const [lastAdded, setLastAdded] = useState<CartItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setItems(read<CartItem[]>(CART_KEY, []));
    setOrder(read<Order | null>(ORDER_KEY, null));
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) write(CART_KEY, items);
  }, [items, ready]);

  const itemsRef = useRef<CartItem[]>([]);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const add: CartCtx["add"] = useCallback((input, opts) => {
    const id = `${input.slug}|${input.variant}|${input.grade}`;
    const qty = input.qty ?? 1;
    const prev = itemsRef.current;
    const existing = prev.find((i) => i.id === id);
    const added: CartItem = existing
      ? { ...existing, qty: Math.min(9, existing.qty + qty), care: existing.care || input.care }
      : { ...input, id, qty };
    const next = existing ? prev.map((i) => (i.id === id ? added : i)) : [...prev, added];
    itemsRef.current = next;
    setItems(next);
    setLastAdded(added);
    if (!opts?.silent) setDrawerOpen(true);
  }, []);

  const setQty = useCallback((id: string, qty: number) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, qty: Math.max(1, Math.min(9, qty)) } : i)));
  }, []);
  const remove = useCallback((id: string) => setItems((prev) => prev.filter((i) => i.id !== id)), []);
  const toggleCare = useCallback(
    (id: string, on: boolean) => setItems((prev) => prev.map((i) => (i.id === id ? { ...i, care: on } : i))),
    [],
  );
  const clear = useCallback(() => setItems([]), []);
  const saveOrder = useCallback((o: Order) => {
    setOrder(o);
    write(ORDER_KEY, o);
  }, []);

  const value = useMemo<CartCtx>(() => {
    const itemsTotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    const careTotal = items.reduce((s, i) => s + (i.care ? careFor(i.kind) * i.qty : 0), 0);
    return {
      items,
      count: items.reduce((s, i) => s + i.qty, 0),
      itemsTotal,
      careTotal,
      subtotal: itemsTotal + careTotal,
      ready,
      add,
      setQty,
      remove,
      toggleCare,
      clear,
      lastAdded,
      drawerOpen,
      closeDrawer: () => setDrawerOpen(false),
      order,
      saveOrder,
    };
  }, [items, ready, add, setQty, remove, toggleCare, clear, lastAdded, drawerOpen, order, saveOrder]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCart must be used inside CartProvider");
  return v;
}
