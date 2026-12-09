"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { addUnit } from "@/app/console/stock-actions";
import type { UnitDraft } from "@/lib/units";
import { Labelled, Select } from "./fields";

export type ProductChoice = { slug: string; name: string; kind: "phone" | "laptop"; colors: string[]; storages: string[]; grades: { id: string; label: string }[] };

/** Books a device into the lab: which listing it is, its IMEI or serial, colour, size, expected grade and cost. */
export function AddUnitForm({ products, initialSlug, closeHref }: { products: ProductChoice[]; initialSlug?: string; closeHref: string }) {
  const router = useRouter();
  const first = products.find((p) => p.slug === initialSlug) ?? products[0];
  const [slug, setSlug] = useState(first.slug);
  const p = products.find((x) => x.slug === slug)!;
  const [color, setColor] = useState(first.colors[0]);
  const [storage, setStorage] = useState(first.storages[0]);
  const [grade, setGrade] = useState(first.grades[0].id);
  const [errors, setErrors] = useState<Partial<Record<keyof UnitDraft, string>>>({});
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  const pickProduct = (s: string) => {
    const n = products.find((x) => x.slug === s)!;
    setSlug(s);
    setColor(n.colors[0]);
    setStorage(n.storages[0]);
    setGrade(n.grades[0].id);
    setErrors({});
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    // Typed fields are read from the form, so nothing typed while a save is running can be lost.
    const data = new FormData(e.currentTarget as HTMLFormElement);
    const serial = String(data.get("serial") ?? "");
    const cost = String(data.get("cost") ?? "").trim();
    const costN = cost ? Number(cost.replace(/[,\s₦]/g, "")) : null;
    start(async () => {
      const r = await addUnit({ slug, serial, color, storage, grade, cost: costN });
      if (r.ok) return router.push(`/console/units?open=${r.id}`, { scroll: false });
      setErrors(r.errors);
      const firstBad = Object.keys(r.errors)[0];
      form.current?.querySelector<HTMLElement>(`[name="${firstBad}"]`)?.focus();
    });
  };

  return (
    <form ref={form} onSubmit={submit} noValidate className="flex min-h-full flex-col gap-4">
      <p className="text-[15px] text-ink-2">It starts in the lab. It goes on sale once every lab point is checked.</p>
      <Labelled label="Product" error={errors.slug}>
        {(a) => (
          <Select {...a} name="slug" value={slug} onChange={(e) => pickProduct(e.target.value)}>
            {products.map((x) => (
              <option key={x.slug} value={x.slug}>
                {x.name}
              </option>
            ))}
          </Select>
        )}
      </Labelled>
      <Labelled label={p.kind === "phone" ? "IMEI" : "Serial number"} error={errors.serial} hint={p.kind === "phone" ? "15 digits. Dial *#06# or look in Settings › About." : "From the label under the laptop or in its settings."}>
        {(a) => (
          <input
            {...a}
            name="serial"
            defaultValue=""
            inputMode={p.kind === "phone" ? "numeric" : "text"}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            className="input font-mono"
          />
        )}
      </Labelled>
      <div className="grid grid-cols-2 gap-3">
        <Labelled label="Colour" error={errors.color}>
          {(a) => (
            <Select {...a} name="color" value={color} onChange={(e) => setColor(e.target.value)}>
              {p.colors.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          )}
        </Labelled>
        <Labelled label="Storage" error={errors.storage}>
          {(a) => (
            <Select {...a} name="storage" value={storage} onChange={(e) => setStorage(e.target.value)}>
              {p.storages.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          )}
        </Labelled>
      </div>
      <Labelled label="Expected grade" error={errors.grade} hint="You can change it after the lab check.">
        {(a) => (
          <Select {...a} name="grade" value={grade} onChange={(e) => setGrade(e.target.value)}>
            {p.grades.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </Select>
        )}
      </Labelled>
      <Labelled label="What we paid (optional)" error={errors.cost} hint="Only staff see this.">
        {(a) => <input {...a} name="cost" defaultValue="" inputMode="numeric" placeholder="₦" className="input num" />}
      </Labelled>
      <div className="sticky -bottom-4 -mx-5 mt-auto flex gap-2 border-t border-line bg-surface px-5 pb-4 pt-3">
        <button type="button" onClick={() => router.push(closeHref, { scroll: false })} className="btn btn-outline min-h-11 px-4 text-sm">
          Cancel
        </button>
        <button type="submit" disabled={pending} className="btn btn-primary min-h-11 flex-1 px-4 text-sm disabled:opacity-60">
          {pending ? "Adding…" : "Add to the lab"}
        </button>
      </div>
    </form>
  );
}
