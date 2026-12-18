"use client";

import { useEffect, useState } from "react";
import type { Order } from "./cart";
import type { Fees } from "./cart-math";
import type { StoreInfo } from "./store-info-types";

/**
 * Sends a copy of something made on this device (an order, a repair booking) to the server.
 * The device copy stays the source for guests, so a failure here never blocks the customer:
 * it is logged, and the order still shows on this device.
 */
export function record(path: "/api/repairs", body: unknown) {
  fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), keepalive: true })
    .then((r) => {
      if (!r.ok && r.status !== 503) console.warn(`[sync] ${path} answered ${r.status}`);
    })
    .catch((e) => console.warn(`[sync] ${path} failed`, e));
}

export type SoldOutLine = { id: string; name: string; grade: string; variant: string };

/**
 * Sends a new order and waits for the answer, because the server holds a device for each item.
 * Only "sold out", a promo code that no longer works, or delivery fees changed by staff stop the order; anything else (accounts off, offline, slow) lets it go ahead on this device.
 */
export async function submitOrder(order: unknown): Promise<{ soldOut: SoldOutLine[]; promo?: string; fees?: Fees; changed?: string; store?: StoreInfo }> {
  try {
    const r = await fetch("/api/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(order),
      signal: AbortSignal.timeout(10_000),
    });
    if (r.status === 409) {
      const body = (await r.json()) as { soldOut?: SoldOutLine[]; promo?: string; fees?: Fees; changed?: string; store?: StoreInfo };
      return { soldOut: body.soldOut ?? [], promo: body.promo, fees: body.fees, changed: body.changed, store: body.store };
    }
    if (!r.ok && r.status !== 503) console.warn(`[sync] /api/orders answered ${r.status}`);
  } catch (e) {
    console.warn("[sync] /api/orders failed", e);
  }
  return { soldOut: [] };
}

/**
 * Asks the server to start a Paystack transaction for a placed order.
 * Returns the authorization_url the customer should be redirected to, or null
 * when Paystack is not configured (503) or anything else goes wrong (the caller
 * falls back to the processing page).
 */
export async function initializePayment(orderId: string): Promise<string | null> {
  try {
    const r = await fetch("/api/payments/initialize", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ orderId }),
      signal: AbortSignal.timeout(15_000),
    });
    if (r.status === 503) return null; // Paystack not configured — graceful fallback
    if (!r.ok) {
      console.warn(`[sync] /api/payments/initialize answered ${r.status}`);
      return null;
    }
    const body = (await r.json()) as { authorization_url?: string };
    return body.authorization_url ?? null;
  } catch (e) {
    console.warn("[sync] /api/payments/initialize failed", e);
    return null;
  }
}

/**
 * An order that isn't on this device, fetched from the signed-in account.
 * undefined while looking, null when there is none (signed out, someone else's, or accounts off).
 */
export function useAccountOrder(id: string, skip: boolean): Order | null | undefined {
  const [found, setFound] = useState<{ id: string; order: Order | null } | null>(null);
  useEffect(() => {
    if (skip) return;
    let live = true;
    fetch(`/api/orders/${encodeURIComponent(id)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((o: Order | null) => live && setFound({ id, order: o }))
      .catch(() => live && setFound({ id, order: null }));
    return () => {
      live = false;
    };
  }, [id, skip]);
  if (skip) return null;
  return found?.id === id ? found.order : undefined;
}
