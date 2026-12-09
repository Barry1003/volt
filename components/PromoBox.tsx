"use client";

import { useId, useState } from "react";
import { useCart } from "@/lib/cart";
import { naira } from "@/lib/data";
import { normalizeCode, promoLabel, type Promo } from "@/lib/promo";

/**
 * Promo code entry for the cart summary. A code is looked up on the server, then kept with the cart;
 * the order is checked again when it is placed. Under the minimum spend it says how much more to add.
 */
export function PromoBox({ subtotal }: { subtotal: number }) {
  const { promo, setPromo } = useCart();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (promo) {
    const short = promo.minSubtotal - subtotal;
    return (
      <div className="flex flex-col gap-1 rounded-[10px] border border-line px-3.5 py-3">
        <div className="flex items-center justify-between gap-3">
          <span className="flex min-w-0 flex-col">
            <span className="font-mono text-[13px] font-semibold">{promo.code}</span>
            <span className="text-[13px] text-muted">{promoLabel(promo)}</span>
          </span>
          <button type="button" onClick={() => setPromo(null)} className="min-h-11 shrink-0 px-1 text-[13px] font-bold text-accent">
            Remove
          </button>
        </div>
        {short > 0 && (
          <p role="status" className="text-[13px] font-medium text-ink-2">
            Add <span className="num font-bold">{naira(short)}</span> more to use it.
          </p>
        )}
      </div>
    );
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} aria-expanded={false} className="min-h-11 self-start text-sm font-bold text-accent">
        Have a promo code?
      </button>
    );
  }

  const apply = async (e: React.FormEvent) => {
    e.preventDefault();
    const c = normalizeCode(code);
    if (!c) return setError("Enter a code.");
    setBusy(true);
    setError("");
    try {
      const r = await fetch(`/api/promo?code=${encodeURIComponent(c)}`);
      const body = (await r.json()) as Promo | { message: string };
      if (r.ok) {
        setPromo(body as Promo);
        setCode("");
        setOpen(false);
      } else setError((body as { message: string }).message);
    } catch {
      setError("We couldn’t check that code. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={apply} noValidate className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-bold">
        Promo code
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoFocus
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-err` : undefined}
          className="input font-mono uppercase"
        />
        <button type="submit" disabled={busy} className="btn btn-outline shrink-0 px-5 text-sm disabled:opacity-60">
          {busy ? "Checking…" : "Apply"}
        </button>
      </div>
      {error && (
        <p id={`${id}-err`} className="text-[13px] font-medium text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
