"use client";

import { useRef, useState, useTransition } from "react";
import { setPrice } from "@/app/console/stock-actions";
import { naira } from "@/lib/data";

export function PriceEditor({ slug, basePrice, baseOld, currentPrice, currentOld }: {
  slug: string;
  basePrice: number;
  baseOld: number;
  currentPrice: number;
  currentOld: number;
}) {
  const [open, setOpen] = useState(false);
  const [price, setP] = useState(String(currentPrice));
  const [old, setO] = useState(String(currentOld));
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  const hasOverride = currentPrice !== basePrice || currentOld !== baseOld;

  const save = () => {
    setError("");
    const p = parseInt(price, 10);
    const o = parseInt(old, 10);
    if (isNaN(p) || p < 1000) { setError("Enter a valid price"); return; }
    if (isNaN(o) || o < 1000) { setError("Enter a valid old price"); return; }
    if (o <= p) { setError("\"Was\" price must be higher"); return; }
    start(async () => {
      const isDefault = p === basePrice && o === baseOld;
      const r = await setPrice(slug, isDefault ? null : p, isDefault ? null : o);
      if (!r.ok) setError(r.error);
      else setOpen(false);
    });
  };

  const reset = () => {
    setError("");
    start(async () => {
      const r = await setPrice(slug, null, null);
      if (!r.ok) setError(r.error);
      else {
        setP(String(basePrice));
        setO(String(baseOld));
        setOpen(false);
      }
    });
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group flex items-center gap-1.5 text-left"
      >
        <span className="num">{naira(currentPrice)}</span>
        {hasOverride && <span className="h-1.5 w-1.5 rounded-full bg-accent" title="Price set in console" />}
        <span className="text-[11px] font-bold text-accent opacity-0 transition-opacity group-hover:opacity-100">Edit</span>
      </button>
    );
  }

  return (
    <div ref={ref} className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <label className="flex flex-col gap-0.5">
          <span className="text-[11px] font-semibold text-muted-2">Price</span>
          <input
            type="number"
            value={price}
            onChange={(e) => setP(e.target.value)}
            className="input num w-28 px-2 py-1.5 text-sm"
            min={1000}
            step={1000}
          />
        </label>
        <label className="flex flex-col gap-0.5">
          <span className="text-[11px] font-semibold text-muted-2">Was</span>
          <input
            type="number"
            value={old}
            onChange={(e) => setO(e.target.value)}
            className="input num w-28 px-2 py-1.5 text-sm"
            min={1000}
            step={1000}
          />
        </label>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={save}
          className="btn btn-primary px-3 py-1.5 text-xs disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save"}
        </button>
        {hasOverride && (
          <button
            type="button"
            disabled={pending}
            onClick={reset}
            className="text-xs font-bold text-accent disabled:opacity-60"
          >
            Reset to default
          </button>
        )}
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-xs font-semibold text-muted"
        >
          Cancel
        </button>
      </div>
      {error && <p className="text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}
