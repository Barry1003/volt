"use client";

import { useState, useTransition } from "react";
import { listUnit, saveLab } from "@/app/console/stock-actions";
import type { LabSection } from "@/lib/lab";
import { Labelled, Select } from "./fields";

type Props = {
  id: string;
  sections: LabSection[];
  grades: { id: string; label: string; min: number }[];
  initial: { checks: Record<string, boolean>; battery: number | null; grade: string; notes: string };
};

/**
 * The lab check for one unit: every point ticked, battery health read, grade confirmed.
 * Progress can be saved part way; listing it for sale checks everything again on the server.
 */
export function LabForm({ id, sections, grades, initial }: Props) {
  const [checks, setChecks] = useState(initial.checks);
  const [battery, setBattery] = useState(initial.battery?.toString() ?? "");
  const [grade, setGrade] = useState(initial.grade);
  const [notes, setNotes] = useState(initial.notes);
  const [msg, setMsg] = useState<{ tone: "error" | "ok"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [doing, setDoing] = useState<"save" | "list" | null>(null);

  const all = sections.flatMap((s) => s.items.map((i) => i.id));
  const done = all.filter((x) => checks[x]).length;
  const g = grades.find((x) => x.id === grade);

  const toggle = (k: string) => setChecks((c) => ({ ...c, [k]: !c[k] }));
  const setSection = (s: LabSection, on: boolean) => setChecks((c) => ({ ...c, ...Object.fromEntries(s.items.map((i) => [i.id, on])) }));

  const run = (what: "save" | "list") => {
    const b = battery.trim() ? Number(battery) : null;
    setMsg(null);
    setDoing(what);
    start(async () => {
      const input = { checks, battery: b, grade, notes };
      const r = await (what === "save" ? saveLab(id, input) : listUnit(id, input));
      if (!r.ok) setMsg({ tone: "error", text: r.error });
      else if (what === "save") setMsg({ tone: "ok", text: "Saved." });
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <h3 className="text-[15px] font-bold">Lab check</h3>
          <span className="num text-[13px] font-semibold text-muted" aria-live="polite">
            {done} of {all.length} checked
          </span>
        </div>
        <span className="h-1.5 overflow-hidden rounded-full bg-ink/10">
          <span className="block h-full origin-left bg-ink transition-transform duration-200" style={{ transform: `scaleX(${done / all.length})` }} />
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Labelled label="Battery health" hint={g && g.id !== "new" ? `${g.label} needs ${g.min}% or more` : "Sealed: not needed"}>
          {(a) => (
            <span className="relative block">
              <input {...a} value={battery} onChange={(e) => setBattery(e.target.value.replace(/\D/g, "").slice(0, 3))} inputMode="numeric" className="input num pr-9" />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted">%</span>
            </span>
          )}
        </Labelled>
        <Labelled label="Grade">
          {(a) => (
            <Select {...a} value={grade} onChange={(e) => setGrade(e.target.value)}>
              {grades.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </Select>
          )}
        </Labelled>
      </div>

      {sections.map((s) => {
        const sectionDone = s.items.every((i) => checks[i.id]);
        return (
          <fieldset key={s.title} className="flex flex-col">
            <div className="flex items-center justify-between gap-2 pb-1">
              <legend className="text-[13px] font-bold text-muted-2">{s.title}</legend>
              <button type="button" onClick={() => setSection(s, !sectionDone)} className="min-h-11 px-1 text-[13px] font-bold text-accent">
                {sectionDone ? "Clear" : "All passed"}
              </button>
            </div>
            <div className="card divide-y divide-line">
              {s.items.map((i) => (
                <label key={i.id} className="flex min-h-11 cursor-pointer items-center gap-3 px-3.5 py-2 text-[15px]">
                  <input type="checkbox" checked={!!checks[i.id]} onChange={() => toggle(i.id)} className="h-5 w-5 shrink-0 accent-[var(--color-ink)]" />
                  <span className={checks[i.id] ? "text-ink" : "text-ink-2"}>{i.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}

      <Labelled label="Marks and notes (optional)" hint="What a buyer should know, like a hairline mark on the frame.">
        {(a) => <textarea {...a} value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} maxLength={500} className="input py-3" />}
      </Labelled>

      <div className="sticky -bottom-4 -mx-5 flex flex-col gap-2 border-t border-line bg-surface px-5 pb-4 pt-3">
        <div className="flex gap-2">
          <button type="button" disabled={pending} onClick={() => run("save")} className="btn btn-outline min-h-11 px-4 text-sm disabled:opacity-60">
            {pending && doing === "save" ? "Saving…" : "Save progress"}
          </button>
          <button type="button" disabled={pending} onClick={() => run("list")} className="btn btn-primary min-h-11 flex-1 px-4 text-sm disabled:opacity-60">
            {pending && doing === "list" ? "Listing…" : "Put on sale"}
          </button>
        </div>
        {msg && (
          <p role={msg.tone === "error" ? "alert" : "status"} className={`text-[13px] font-medium ${msg.tone === "error" ? "text-danger" : "text-muted"}`}>
            {msg.text}
          </p>
        )}
      </div>
    </div>
  );
}
