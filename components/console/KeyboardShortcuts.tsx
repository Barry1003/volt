"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

const ROUTES: Record<string, string> = {
  h: "/console",
  o: "/console/orders",
  r: "/console/repairs",
  u: "/console/units",
  p: "/console/products",
  c: "/console/customers",
  m: "/console/promotions",
  s: "/console/settings",
};

export function KeyboardShortcuts() {
  const router = useRouter();
  const gRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [toast, setToast] = useState<string | null>(null);

  const dismiss = useCallback(() => {
    setToast(null);
    gRef.current = false;
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "?" && e.shiftKey) {
        e.preventDefault();
        setToast((v) => (v ? null : "shortcuts"));
        return;
      }

      if (e.key === "Escape") { dismiss(); return; }

      if (e.key === "g" || e.key === "G") {
        gRef.current = true;
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => { gRef.current = false; }, 1500);
        return;
      }

      if (gRef.current && ROUTES[e.key.toLowerCase()]) {
        e.preventDefault();
        router.push(ROUTES[e.key.toLowerCase()]);
        gRef.current = false;
        clearTimeout(timerRef.current);
      }
    };

    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [router, dismiss]);

  if (toast !== "shortcuts") return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={dismiss}>
      <div className="card w-full max-w-sm px-6 py-5" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Keyboard shortcuts</h2>
          <button onClick={dismiss} className="text-sm font-bold text-muted hover:text-ink">Esc</button>
        </div>
        <p className="mb-3 text-[13px] font-semibold text-muted">Press <kbd className="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-xs">g</kbd> then a letter:</p>
        <dl className="flex flex-col gap-1.5 text-sm">
          {Object.entries(ROUTES).map(([key, path]) => (
            <div key={key} className="flex items-center justify-between">
              <dt className="font-medium">{path.replace("/console", "").replace("/", "") || "Overview"}</dt>
              <dd>
                <kbd className="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-xs">g</kbd>
                {" "}
                <kbd className="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-xs">{key}</kbd>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
