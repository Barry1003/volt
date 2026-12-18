"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { createPromo, setPromoActive } from "@/app/console/promo-actions";
import { naira } from "@/lib/data";
import { normalizeCode, promoLabel, type PromoDraft, type PromoKind } from "@/lib/promo";
import { Labelled } from "./fields";

/** Whether staff have a code switched on. Ended or used-up codes say so in their own tag. */
export function PromoSwitch({ code, active }: { code: string; active: boolean }) {
  const [on, setOn] = useState(active);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <span className="flex flex-col items-start gap-1">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={`${code} switched on`}
        disabled={pending}
        onClick={() => {
          const next = !on;
          setOn(next);
          setError("");
          start(async () => {
            const r = await setPromoActive(code, next);
            if (!r.ok) {
              setOn(!next);
              setError(r.error);
            }
          });
        }}
        className="flex min-h-11 items-center gap-2.5 text-[13px] font-semibold"
      >
        <span className={`relative h-6 w-10 rounded-full transition-colors duration-150 ${on ? "bg-ink" : "bg-ink/15"}`}>
          <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-surface shadow-sm transition-transform duration-150 ${on ? "translate-x-4" : ""}`} />
        </span>
        {on ? "On" : "Off"}
      </button>
      {error && <span className="text-[13px] font-medium text-danger">{error}</span>}
    </span>
  );
}

const KINDS: { id: PromoKind; label: string; note: string }[] = [
  { id: "percent", label: "Percent off", note: "Off the devices, not Volt Care" },
  { id: "amount", label: "Naira off", note: "A fixed amount off the devices" },
  { id: "delivery", label: "Free delivery", note: "Any delivery speed" },
];

const toNumber = (v: FormDataEntryValue | null) => {
  const t = String(v ?? "").replace(/[,\s₦%]/g, "");
  return t ? Number(t) : null;
};

/** Creates a code. Typed fields are read from the form on submit, so nothing typed during a save is lost. */
export function NewPromoForm({ closeHref }: { closeHref: string }) {
  const router = useRouter();
  const [kind, setKind] = useState<PromoKind>("percent");
  const [errors, setErrors] = useState<Partial<Record<keyof PromoDraft, string>>>({});
  const [preview, setPreview] = useState("");
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  const read = (f: HTMLFormElement): PromoDraft => {
    const data = new FormData(f);
    return {
      code: normalizeCode(String(data.get("code") ?? "")),
      kind,
      value: toNumber(data.get("value")) ?? 0,
      maxOff: toNumber(data.get("maxOff")),
      minSubtotal: toNumber(data.get("minSubtotal")) ?? 0,
      maxUses: toNumber(data.get("maxUses")),
      endsOn: String(data.get("endsOn") ?? "") || null,
    };
  };

  const updatePreview = () => {
    if (!form.current) return;
    const d = read(form.current);
    const what = kind === "delivery" || d.value ? promoLabel({ kind, value: d.value, maxOff: d.maxOff }) : "";
    setPreview(what ? `${d.code || "The code"} gives ${what.charAt(0).toLowerCase()}${what.slice(1)}${d.minSubtotal ? ` on carts of ${naira(d.minSubtotal)} or more` : ""}.` : "");
  };

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = read(e.currentTarget);
    start(async () => {
      const r = await createPromo(d);
      if (r.ok) return router.push(closeHref, { scroll: false });
      setErrors(r.errors);
      form.current?.querySelector<HTMLElement>(`[name="${Object.keys(r.errors)[0]}"]`)?.focus();
    });
  };

  return (
    <form ref={form} onSubmit={submit} onChange={updatePreview} noValidate className="flex min-h-full flex-col gap-4">
      <Labelled label="Code" error={errors.code} hint="Letters and digits, like VOLT10. Customers type it in the cart.">
        {(a) => <input {...a} name="code" defaultValue="" autoComplete="off" autoCapitalize="characters" spellCheck={false} className="input font-mono uppercase" />}
      </Labelled>

      <fieldset className="flex flex-col gap-2">
        <legend className="pb-1.5 text-[13px] font-bold text-ink-2">What it gives</legend>
        <div role="radiogroup" className="grid gap-2 sm:grid-cols-3">
          {KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              role="radio"
              aria-checked={kind === k.id}
              onClick={() => {
                setKind(k.id);
                setErrors({});
                requestAnimationFrame(updatePreview);
              }}
              className="option flex min-h-11 flex-col gap-0.5 px-3.5 py-2.5"
            >
              <span className="text-sm font-bold">{k.label}</span>
              <span className="text-xs text-muted">{k.note}</span>
            </button>
          ))}
        </div>
      </fieldset>

      {kind !== "delivery" && (
        <div className="grid grid-cols-2 gap-3">
          <Labelled label={kind === "percent" ? "Percent off" : "Naira off"} error={errors.value} hint={kind === "percent" ? "1 to 50" : undefined}>
            {(a) => <input {...a} key={kind} name="value" defaultValue="" inputMode="numeric" placeholder={kind === "percent" ? "%" : "₦"} className="input num" />}
          </Labelled>
          {kind === "percent" && (
            <Labelled label="Most it can take off" error={errors.maxOff} hint="Optional">
              {(a) => <input {...a} name="maxOff" defaultValue="" inputMode="numeric" placeholder="₦" className="input num" />}
            </Labelled>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Labelled label="Minimum cart" error={errors.minSubtotal} hint="Optional">
          {(a) => <input {...a} name="minSubtotal" defaultValue="" inputMode="numeric" placeholder="₦" className="input num" />}
        </Labelled>
        <Labelled label="Times it can be used" error={errors.maxUses} hint="Optional, across all customers">
          {(a) => <input {...a} name="maxUses" defaultValue="" inputMode="numeric" className="input num" />}
        </Labelled>
      </div>

      <Labelled label="Last day (optional)" error={errors.endsOn} hint="It stops at midnight, Lagos time.">
        {(a) => <input {...a} name="endsOn" type="date" defaultValue="" className="input" />}
      </Labelled>

      {preview && (
        <p role="status" className="rounded-[10px] bg-ground px-3.5 py-3 text-[15px] text-ink-2">
          {preview}
        </p>
      )}

      <div className="sticky -bottom-4 -mx-5 mt-auto flex gap-2 border-t border-line bg-surface px-5 pb-4 pt-3">
        <button type="button" onClick={() => router.push(closeHref, { scroll: false })} className="btn btn-outline min-h-11 px-4 text-sm">
          Cancel
        </button>
        <button type="submit" disabled={pending} className="btn btn-primary min-h-11 flex-1 px-4 text-sm disabled:opacity-60">
          {pending ? "Creating…" : "Create code"}
        </button>
      </div>
    </form>
  );
}
