"use client";

import { useSyncExternalStore } from "react";

export type PerformanceTier = "high" | "medium" | "low" | "fallback";

let cachedGpuTier: PerformanceTier | null = null;

function getPerformanceTier(): PerformanceTier {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "fallback";
  if (cachedGpuTier) return cachedGpuTier;

  const canvas = document.createElement("canvas");
  const hasWebGL2 = !!canvas.getContext("webgl2");
  const hasWebGL = hasWebGL2 || !!canvas.getContext("webgl");
  if (!hasWebGL) return (cachedGpuTier = "fallback");

  const cores = navigator.hardwareConcurrency ?? 2;
  const memory = (navigator as { deviceMemory?: number }).deviceMemory ?? 4;
  cachedGpuTier = hasWebGL2
    ? cores >= 4 && memory >= 4 ? "high" : "medium"
    : "low";
  return cachedGpuTier;
}

function subscribeToMotion(onChange: () => void): () => void {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

export function useDevicePerformance(): PerformanceTier {
  return useSyncExternalStore(subscribeToMotion, getPerformanceTier, () => "fallback");
}
