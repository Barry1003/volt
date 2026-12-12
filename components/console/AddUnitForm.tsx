"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { addUnit } from "@/app/console/stock-actions";
import { Icon } from "@/components/icons";
import { isImei, isSerial, type UnitDraft } from "@/lib/units";
import { ScanButton } from "./ScanButton";

export type ProductChoice = {
  slug: string;
  name: string;
  brand: string;
  kind: "phone" | "laptop";
  image: string;
  condition: string;
  colors: { name: string; hex: string }[];
  storages: string[];
  grades: { id: string; label: string; note: string }[];
};

type Added = { id: string; serial: string; line: string };
type Errors = Partial<Record<keyof UnitDraft, string>>;

const digits = (s: string) => s.replace(/\D/g, "");
const withCommas = (s: string) => (s ? Number(s).toLocaleString("en-NG") : "");

/**
 * Books devices into the lab. Built for a delivery from a supplier: pick what the devices are once
 * (product, colour, storage, grade), then type or scan each IMEI and press Enter. The choices stay,
 * the IMEI box clears, and each device added is listed at the top until the drawer is closed.
 */
export function AddUnitForm({ products, initialSlug, closeHref }: { products: ProductChoice[]; initialSlug?: string; closeHref: string }) {
  const initial = products.find((p) => p.slug === initialSlug);
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [picking, setPicking] = useState(!initial);
  const p = products.find((x) => x.slug === slug);
  // A choice is made for staff only when there is one option, so nothing is added as the wrong colour by default.
  const only = <T,>(xs: T[] | undefined) => (xs?.length === 1 ? xs[0] : undefined);
  const [color, setColor] = useState(only(initial?.colors)?.name ?? "");
  const [storage, setStorage] = useState(only(initial?.storages) ?? "");
  const [grade, setGrade] = useState(only(initial?.grades)?.id ?? "");
  const [serial, setSerial] = useState("");
  const [cost, setCost] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [added, setAdded] = useState<Added[]>([]);
  const [pending, start] = useTransition();
  const serialRef = useRef<HTMLInputElement>(null);

  const pickProduct = (s: string) => {
    const n = products.find((x) => x.slug === s)!;
    setSlug(s);
    setColor(only(n.colors)?.name ?? "");
    setStorage(only(n.storages) ?? "");
    setGrade(only(n.grades)?.id ?? "");
    setErrors({});
    setPicking(false);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pending) return;
    if (!p) {
      setErrors({ slug: "Pick the product first." });
      setPicking(true);
      return;
    }
    const missing: Errors = {};
    if (!color) missing.color = "Pick a colour.";
    if (!storage) missing.storage = "Pick a storage size.";
    if (!grade) missing.grade = "Pick a grade.";
    if (Object.keys(missing).length) {
      setErrors(missing);
      return;
    }
    const draft = { slug, serial, color, storage, grade, cost: cost ? Number(cost) : null };
    start(async () => {
      const r = await addUnit(draft);
      if (!r.ok) {
        setErrors(r.errors);
        if (r.errors.serial) serialRef.current?.focus();
        return;
      }
      const gradeName = p.grades.find((g) => g.id === grade)?.label ?? grade;
      setAdded((a) => [{ id: r.id, serial: serial.replace(/[\s-]/g, "").toUpperCase(), line: `${p.name} · ${color} · ${storage} · ${gradeName}` }, ...a]);
      setSerial("");
      setCost("");
      setErrors({});
      serialRef.current?.focus();
    });
  };

  const done = added.length > 0;

  return (
    <form onSubmit={submit} noValidate className="flex min-h-full flex-col gap-6">
      {done ? (
        <section aria-live="polite" className="flex flex-col gap-2 rounded-[10px] border border-line bg-ground px-3.5 py-3">
          <p className="flex items-center gap-2 text-[13px] font-bold">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-ink text-white">
              <Icon name="check" size={12} strokeWidth={2.5} />
            </span>
            {added.length} added to the lab
          </p>
          <ul className="flex max-h-32 flex-col gap-1 overflow-y-auto">
            {added.map((a) => (
              <li key={a.id} className="flex items-baseline gap-2 text-[13px]">
                <span className="font-mono font-medium">{a.serial}</span>
                <span className="min-w-0 flex-1 truncate text-muted">{a.line}</span>
                <Link href={`/console/units?open=${a.id}`} scroll={false} aria-label={`Start the lab check on ${a.serial}`} className="shrink-0 font-bold text-accent">
                  Check it
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="text-[15px] text-ink-2">
          Pick what the devices are, then enter each IMEI or serial. Every device starts in the lab and goes on sale once its check is done.
        </p>
      )}

      {/* 1. Which product */}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 flex w-full items-center justify-between text-[13px] font-bold text-ink-2">
          <span>Product</span>
          {p && !picking && (
            <button type="button" onClick={() => setPicking(true)} className="text-[13px] font-bold text-accent">
              Change
            </button>
          )}
        </legend>
        {picking || !p ? (
          <div role="radiogroup" aria-label="Product" className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {products.map((x) => (
              <button
                key={x.slug}
                type="button"
                role="radio"
                aria-checked={x.slug === slug}
                onClick={() => pickProduct(x.slug)}
                className="option flex min-h-14 items-center gap-3 rounded-[10px] border border-line bg-surface px-2.5 py-2 text-left"
              >
                <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[8px] bg-plate">
                  <Image src={x.image} alt="" fill sizes="40px" className="object-contain p-1" />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-bold">{x.name}</span>
                  <span className="truncate text-xs text-muted">
                    {x.brand} · {x.condition}
                  </span>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-[10px] border border-ink px-3 py-2.5">
            <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[8px] bg-plate">
              <Image src={p.image} alt="" fill sizes="48px" className="object-contain p-1" />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-[15px] font-bold">{p.name}</span>
              <span className="truncate text-[13px] text-muted">
                {p.brand} · {p.condition} · {p.kind === "phone" ? "Phone" : "Laptop"}
              </span>
            </span>
          </div>
        )}
        {errors.slug && <p className="text-[13px] font-medium text-danger">{errors.slug}</p>}
      </fieldset>

      {p && !picking && (
        <>
          {/* 2. Which version */}
          <Choice label="Colour" error={errors.color}>
            {p.colors.map((c) => (
              <ChoiceButton key={c.name} on={c.name === color} onClick={() => setColor(c.name)}>
                <span aria-hidden className="h-3.5 w-3.5 shrink-0 rounded-full border border-ink/15" style={{ background: c.hex }} />
                {c.name}
              </ChoiceButton>
            ))}
          </Choice>
          <Choice label="Storage" error={errors.storage}>
            {p.storages.map((s) => (
              <ChoiceButton key={s} on={s === storage} onClick={() => setStorage(s)}>
                {s}
              </ChoiceButton>
            ))}
          </Choice>
          {p.grades.length === 1 ? (
            <div className="flex flex-col gap-1">
              <span className="text-[13px] font-bold text-ink-2">Grade</span>
              <span className="text-[15px] font-semibold">
                {p.grades[0].label} <span className="text-[13px] font-medium text-muted">· {p.grades[0].note}</span>
              </span>
            </div>
          ) : (
            <Choice label="Grade we expect" hint="You can change it in the lab check." error={errors.grade}>
              {p.grades.map((g) => (
                <ChoiceButton key={g.id} on={g.id === grade} onClick={() => setGrade(g.id)} wide>
                  <span className="flex flex-col items-start">
                    <span>{g.label}</span>
                    <span className="text-xs font-medium opacity-70">{g.note}</span>
                  </span>
                </ChoiceButton>
              ))}
            </Choice>
          )}

          {/* 3. This device */}
          <div className="flex flex-col gap-4 border-t border-line pt-5">
            <SerialField
              kind={p.kind}
              value={serial}
              onChange={(v) => {
                setSerial(v);
                if (errors.serial) setErrors((e) => ({ ...e, serial: undefined }));
              }}
              error={errors.serial}
              inputRef={serialRef}
            />
            <div className="flex flex-col gap-1.5">
              <label htmlFor="unit-cost" className="text-[13px] font-bold text-ink-2">
                What we paid <span className="font-medium text-muted">(optional, only staff see it)</span>
              </label>
              <span className="relative block">
                <span aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-muted">
                  ₦
                </span>
                <input
                  id="unit-cost"
                  name="cost"
                  value={withCommas(cost)}
                  onChange={(e) => setCost(digits(e.target.value).slice(0, 9))}
                  inputMode="numeric"
                  autoComplete="off"
                  aria-invalid={!!errors.cost}
                  aria-describedby={errors.cost ? "unit-cost-err" : undefined}
                  className="input num pl-8"
                />
              </span>
              {errors.cost && (
                <p id="unit-cost-err" className="text-[13px] font-medium text-danger">
                  {errors.cost}
                </p>
              )}
            </div>
          </div>
        </>
      )}

      <div className="sticky -bottom-4 -mx-5 mt-auto flex gap-2 border-t border-line bg-surface px-5 pb-4 pt-3">
        <Link href={closeHref} scroll={false} className="btn btn-outline min-h-11 px-4 text-sm">
          {done ? "Done" : "Cancel"}
        </Link>
        <button type="submit" disabled={pending || !p || picking} className="btn btn-primary min-h-11 flex-1 px-4 text-sm disabled:opacity-50">
          {pending ? "Adding…" : done ? "Add the next one" : "Add to the lab"}
        </button>
      </div>
    </form>
  );
}

function Choice({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-[13px] font-bold text-ink-2">{label}</legend>
      <div className="flex flex-wrap gap-1.5">{children}</div>
      {error ? <p className="text-[13px] font-medium text-danger">{error}</p> : hint ? <p className="text-[13px] text-muted">{hint}</p> : null}
    </fieldset>
  );
}

function ChoiceButton({ on, onClick, wide, children }: { on: boolean; onClick: () => void; wide?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`chip min-h-11 ${wide ? "flex-1 py-2 text-left" : ""}`}>
      {children}
    </button>
  );
}

/** IMEI or serial, with a live count and check as it is typed, and a camera scan where the browser offers one. */
function SerialField({
  kind,
  value,
  onChange,
  error,
  inputRef,
}: {
  kind: "phone" | "laptop";
  value: string;
  onChange: (v: string) => void;
  error?: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  const phone = kind === "phone";
  const clean = value.replace(/[\s-]/g, "");
  let status: { text: string; tone: "muted" | "ok" | "bad" };
  if (phone) {
    const n = digits(clean).length;
    status =
      n === 0
        ? { text: "15 digits. Dial *#06#, look in Settings › About, or scan the box.", tone: "muted" }
        : n < 15
          ? { text: `${n} of 15 digits`, tone: "muted" }
          : isImei(clean)
            ? { text: "Looks right", tone: "ok" }
            : { text: n > 15 ? "Too many digits" : "That IMEI doesn’t add up. Check for a typo.", tone: "bad" };
  } else {
    status = !clean
      ? { text: "From the label under the laptop, or in its settings.", tone: "muted" }
      : isSerial(clean)
        ? { text: "Looks right", tone: "ok" }
        : { text: "6 to 20 letters and digits", tone: "muted" };
  }
  const shown = error ? { text: error, tone: "bad" as const } : status;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor="unit-serial" className="text-[13px] font-bold text-ink-2">
        {phone ? "IMEI" : "Serial number"}
      </label>
      <div className="flex gap-2">
        <input
          ref={inputRef}
          id="unit-serial"
          name="serial"
          value={value}
          onChange={(e) => onChange(phone ? e.target.value.replace(/[^\d\s-]/g, "") : e.target.value.toUpperCase())}
          inputMode={phone ? "numeric" : "text"}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          enterKeyHint="done"
          aria-invalid={shown.tone === "bad"}
          aria-describedby="unit-serial-note"
          className="input min-w-0 flex-1 font-mono tracking-[0.04em]"
        />
        <ScanButton
          label={phone ? "Scan the IMEI barcode" : "Scan the serial barcode"}
          accept={(raw) => {
            const v = raw.replace(/[\s-]/g, "").toUpperCase();
            return phone ? (isImei(v) ? v : null) : isSerial(v) ? v : null;
          }}
          onScan={(v) => {
            onChange(v);
            inputRef.current?.focus();
          }}
        />
      </div>
      <p
        id="unit-serial-note"
        className={`flex items-center gap-1.5 text-[13px] ${shown.tone === "bad" ? "font-medium text-danger" : shown.tone === "ok" ? "font-semibold text-ink" : "text-muted"}`}
      >
        {shown.tone === "ok" && <Icon name="check" size={14} strokeWidth={2.5} />}
        {shown.text}
      </p>
    </div>
  );
}
