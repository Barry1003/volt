"use client";

import { useSyncExternalStore, useCallback } from "react";

const KEY = "volt.viewed.v1";
const MAX = 10;
const EMPTY: string[] = [];

function getViewed(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

let listeners: Array<() => void> = [];
function notify() {
  for (const l of listeners) l();
}

function subscribe(cb: () => void) {
  listeners.push(cb);
  return () => {
    listeners = listeners.filter((l) => l !== cb);
  };
}

let snapshot = typeof window !== "undefined" ? getViewed() : EMPTY;
function getSnapshot() { return snapshot; }
function getServerSnapshot() { return EMPTY; }

export function useRecentlyViewed() {
  const slugs = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const add = useCallback((slug: string) => {
    try {
      const current = getViewed().filter((s) => s !== slug);
      const next = [slug, ...current].slice(0, MAX);
      localStorage.setItem(KEY, JSON.stringify(next));
      snapshot = next;
      notify();
    } catch { /* storage unavailable */ }
  }, []);

  return { slugs, add };
}
