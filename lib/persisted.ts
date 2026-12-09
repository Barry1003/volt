"use client";

import { useSyncExternalStore } from "react";

/**
 * A tiny localStorage-backed store that React reads with useSyncExternalStore.
 * The server (and the first client render) sees `serverValue`, so hydration never mismatches;
 * the stored value appears right after. Changes in another tab are picked up too.
 */
export function persisted<T>(key: string, serverValue: T, load?: () => T) {
  let cache: T | undefined;
  const subs = new Set<() => void>();

  const get = (): T => {
    if (cache === undefined) {
      try {
        const raw = window.localStorage.getItem(key);
        cache = raw ? (JSON.parse(raw) as T) : load ? load() : serverValue;
      } catch {
        cache = serverValue;
      }
    }
    return cache as T;
  };

  const set = (next: T | ((prev: T) => T)) => {
    cache = typeof next === "function" ? (next as (prev: T) => T)(get()) : next;
    try {
      window.localStorage.setItem(key, JSON.stringify(cache));
    } catch {
      /* storage unavailable: keep working in memory */
    }
    subs.forEach((f) => f());
  };

  const subscribe = (f: () => void) => {
    subs.add(f);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) {
        cache = undefined;
        f();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      subs.delete(f);
      window.removeEventListener("storage", onStorage);
    };
  };

  const use = () => useSyncExternalStore(subscribe, get, () => serverValue);
  return { get, set, use, subscribe };
}

const noop = () => () => {};
/** false on the server and during hydration, true after: use it to wait for stored data. */
export const useIsClient = () => useSyncExternalStore(noop, () => true, () => false);

let minuteSubs = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;
const minute = () => Math.floor(Date.now() / 60_000) * 60_000;
const subscribeMinute = (f: () => void) => {
  minuteSubs.add(f);
  if (!timer) timer = setInterval(() => minuteSubs.forEach((g) => g()), 15_000);
  return () => {
    minuteSubs.delete(f);
    if (!minuteSubs.size && timer) {
      clearInterval(timer);
      timer = null;
      minuteSubs = new Set();
    }
  };
};
/** The current time to the minute, or null on the server and during hydration. */
export function useNow(): Date | null {
  const t = useSyncExternalStore(subscribeMinute, minute, () => null);
  return t === null ? null : new Date(t);
}

const subscribeMotion = (f: () => void) => {
  const m = window.matchMedia("(prefers-reduced-motion: reduce)");
  m.addEventListener("change", f);
  return () => m.removeEventListener("change", f);
};
export const useReducedMotion = () =>
  useSyncExternalStore(subscribeMotion, () => window.matchMedia("(prefers-reduced-motion: reduce)").matches, () => false);
