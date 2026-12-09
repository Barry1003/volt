"use client";

import { useState, useTransition } from "react";
import { setOrderStatus, setRepairStatus } from "@/app/console/actions";

type Step = { to: string; label: string; primary?: boolean };

/**
 * The buttons that move a record on. The main step is the one filled button; side steps (return, cancel)
 * are outlined. A failed change says why under the buttons and changes nothing.
 */
export function StatusButtons({ kind, id, from, steps }: { kind: "order" | "repair"; id: string; from: string; steps: Step[] }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [doing, setDoing] = useState("");
  if (!steps.length) return null;

  const go = (to: string) => {
    setError("");
    setDoing(to);
    start(async () => {
      const r = await (kind === "order" ? setOrderStatus : setRepairStatus)(id, from, to);
      if (!r.ok) setError(r.error);
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {steps.map((s) => (
          <button
            key={s.to}
            type="button"
            disabled={pending}
            onClick={() => go(s.to)}
            className={`btn ${s.primary ? "btn-primary flex-1" : "btn-outline"} min-h-11 px-4 text-sm disabled:opacity-60`}
          >
            {pending && doing === s.to ? "Saving…" : s.label}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-[13px] font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
