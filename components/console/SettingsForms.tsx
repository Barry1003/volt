"use client";

import { useRef, useState, useTransition } from "react";
import { addStaff, removeStaff, saveContact, saveFees } from "@/app/console/settings-actions";
import type { Fees } from "@/lib/cart-math";
import type { FeeErrors } from "@/lib/settings";
import { SOCIALS, type ContactDraft, type ContactErrors } from "@/lib/store";
import { Labelled } from "./fields";

const toNumber = (v: FormDataEntryValue | null) => {
  const t = String(v ?? "").replace(/[,\s₦]/g, "");
  return t ? Number(t) : NaN;
};

/** Delivery fees. Fields are read from the form on save, so nothing typed during a save is lost. */
export function FeesForm({ fees }: { fees: Fees }) {
  const [errors, setErrors] = useState<FeeErrors>({});
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const next: Fees = { standard: toNumber(d.get("standard")), express: toNumber(d.get("express")), freeFrom: toNumber(d.get("freeFrom")) };
    setSaved(false);
    start(async () => {
      const r = await saveFees(next);
      if (r.ok) {
        setErrors({});
        setSaved(true);
        return;
      }
      setErrors(r.errors);
      form.current?.querySelector<HTMLElement>(`[name="${Object.keys(r.errors)[0]}"]`)?.focus();
    });
  };

  const field = (name: keyof Fees, label: string, hint: string) => (
    <Labelled label={label} error={errors[name]} hint={hint}>
      {(a) => <input {...a} name={name} defaultValue={fees[name]} inputMode="numeric" autoComplete="off" className="input num" />}
    </Labelled>
  );

  return (
    <form ref={form} onSubmit={submit} onChange={() => setSaved(false)} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        {field("standard", "Standard delivery", "Next day in Lagos, 2 to 4 days elsewhere")}
        {field("express", "Express delivery", "Lagos, same day")}
        {field("freeFrom", "Free delivery from", "Cart total where standard is free")}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary min-h-11 px-5 text-sm disabled:opacity-60">
          {pending ? "Saving…" : "Save delivery fees"}
        </button>
        <p role="status" className="text-[13px] font-semibold text-success">
          {saved ? "Saved. The shop uses these from now on." : ""}
        </p>
      </div>
    </form>
  );
}

export type TeamMember = { id: string; name: string; phone: string; you: boolean };

/** One person on the team, with a two-step remove so nobody loses access by a slip. */
export function TeamRow({ m }: { m: TeamMember }) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const who = m.name || m.phone;
  return (
    <li className="flex flex-col gap-2 px-4 py-3 lg:px-5">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <span className="flex min-w-0 flex-col">
          <span className="flex items-center gap-2 text-[15px] font-bold">
            {m.name || "No name yet"}
            {m.you && <span className="tag border border-line text-ink-2">You</span>}
          </span>
          <span className="num text-[13px] text-muted">{m.phone}</span>
        </span>
        {!m.you && !asking && (
          <button type="button" onClick={() => setAsking(true)} className="btn btn-outline min-h-11 shrink-0 px-4 text-sm">
            Remove
          </button>
        )}
      </div>
      {asking && (
        <div role="group" aria-label={`Remove ${who}`} className="flex flex-col gap-2.5 rounded-[10px] bg-ground px-3.5 py-3">
          <p className="text-[15px] text-ink-2">
            {who} will lose console access straight away. Their orders and account stay. You can add them back later.
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setAsking(false)} className="btn btn-outline min-h-11 px-4 text-sm">
              Keep
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await removeStaff(m.id);
                  if (!r.ok) setError(r.error);
                })
              }
              className="btn btn-danger min-h-11 px-4 text-sm disabled:opacity-60"
            >
              {pending ? "Removing…" : `Remove ${m.name ? m.name.split(" ")[0] : "them"} from staff`}
            </button>
          </div>
          {error && <p className="text-[13px] font-medium text-danger">{error}</p>}
        </div>
      )}
    </li>
  );
}

/** Adds someone by the phone number they sign in with. */
export function AddStaffForm() {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const who = String(new FormData(e.currentTarget).get("who") ?? "");
        start(async () => {
          const r = await addStaff(who);
          if (r.ok) {
            setError("");
            form.current?.reset();
          } else {
            setError(r.error);
            form.current?.querySelector<HTMLElement>("[name=who]")?.focus();
          }
        });
      }}
      className="flex flex-col gap-3 sm:flex-row sm:items-start"
    >
      <div className="flex-1">
        <Labelled label="Add someone by phone or email" error={error} hint="The number or Google email they sign in with. They need to have signed in once.">
          {(a) => <input {...a} name="who" autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="0803 412 5590 or name@gmail.com" className="input" />}
        </Labelled>
      </div>
      <button type="submit" disabled={pending} className="btn btn-outline min-h-11 shrink-0 px-4 text-sm disabled:opacity-60 sm:mt-[26px]">
        {pending ? "Adding…" : "Add to staff"}
      </button>
    </form>
  );
}


const CONTACT_FIELDS: { name: keyof ContactDraft; label: string; hint: string; type?: string; mode?: "tel" | "email" }[] = [
  { name: "whatsapp", label: "WhatsApp number", hint: "Complaints and “Chat with us” open a chat here", type: "tel", mode: "tel" },
  { name: "phone", label: "Phone number", hint: "For calls, shown in the footer", type: "tel", mode: "tel" },
  { name: "email", label: "Email", hint: "Optional", type: "email", mode: "email" },
  { name: "address", label: "Store address", hint: "Where pickups and walk-in repairs go" },
];

/** Contact details and socials for the footer and the WhatsApp help links. */
export function ContactForm({ draft }: { draft: ContactDraft }) {
  const [errors, setErrors] = useState<ContactErrors>({});
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const next = Object.fromEntries(Object.keys(draft).map((k) => [k, String(data.get(k) ?? "")])) as ContactDraft;
    setSaved(false);
    start(async () => {
      const r = await saveContact(next);
      if (r.ok) {
        setErrors({});
        setSaved(true);
        return;
      }
      setErrors(r.errors);
      form.current?.querySelector<HTMLElement>(`[name="${Object.keys(r.errors)[0]}"]`)?.focus();
    });
  };

  return (
    <form ref={form} onSubmit={submit} onChange={() => setSaved(false)} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {CONTACT_FIELDS.map((f) => (
          <Labelled key={f.name} label={f.label} error={errors[f.name]} hint={f.hint}>
            {(a) => <input {...a} name={f.name} type={f.type ?? "text"} inputMode={f.mode} defaultValue={draft[f.name]} autoComplete="off" className="input" />}
          </Labelled>
        ))}
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="pb-1 text-[13px] font-bold text-ink-2">Socials</legend>
        <p className="text-[13px] text-muted">Type the name, like @volt.ng, or paste the profile link. Leave a box empty to hide it.</p>
        <div className="grid gap-4 pt-1 sm:grid-cols-2">
          {SOCIALS.map((s) => (
            <Labelled key={s.key} label={s.label} error={errors[s.key]}>
              {(a) => <input {...a} name={s.key} defaultValue={draft[s.key]} autoComplete="off" autoCapitalize="none" spellCheck={false} className="input" />}
            </Labelled>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary min-h-11 px-5 text-sm disabled:opacity-60">
          {pending ? "Saving…" : "Save contact details"}
        </button>
        <p role="status" className="text-[13px] font-semibold text-success">
          {saved ? "Saved. The footer shows these from now on." : ""}
        </p>
      </div>
    </form>
  );
}
