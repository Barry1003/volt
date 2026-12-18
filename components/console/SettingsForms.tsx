"use client";

import { useRef, useState, useTransition } from "react";
import {
  addStaff,
  removeStaff,
  saveContact,
  saveDelivery,
  saveNotify,
  savePayments,
  saveProducts,
  saveRepairs,
  saveStore,
  signOutOtherDevices,
} from "@/app/console/settings-actions";
import { Icon } from "@/components/icons";
import type { Fees } from "@/lib/cart-math";
import { relDay, standardDeliveryDay } from "@/lib/delivery";
import { useNow } from "@/lib/persisted";
import {
  DAYS_LONG,
  hourLabel,
  hoursLabel,
  warrantyText,
  type DeliveryTimes,
  type Hours,
  type Payments,
  type RepairErrors,
  type RepairItem,
  type Warranty,
} from "@/lib/shop-settings";
import { SOCIALS, type ContactDraft, type ContactErrors } from "@/lib/store";
import type { NotifyDraft } from "@/lib/complaints";
import { useConsoleTheme, type ConsoleTheme } from "./ConsoleShell";
import { Labelled, Select } from "./fields";

/* ---------- Building blocks ---------- */

/** One settings card: a title and a note, then rows. */
export function SettingsCard({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="card flex flex-col" aria-label={title}>
      <div className="flex flex-col gap-0.5 px-4 pb-3 pt-4 lg:px-6 lg:pt-5">
        <h2 className="text-base font-semibold leading-snug">{title}</h2>
        {sub && <p className="text-[13px] text-muted">{sub}</p>}
      </div>
      <div className="flex flex-col divide-y divide-line border-t border-line">{children}</div>
    </section>
  );
}

/** A setting: what it is and why on the left, the control on the right. Stacks on phones. */
export function Row({ label, sub, children }: { label: string; sub?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid gap-3 px-4 py-4 lg:grid-cols-[minmax(0,240px)_minmax(0,1fr)] lg:gap-8 lg:px-6">
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold">{label}</span>
        {sub && <span className="text-[13px] text-muted">{sub}</span>}
      </div>
      <div className="flex min-w-0 flex-col gap-3">{children}</div>
    </div>
  );
}

/** An on/off switch with its state written beside it. */
export function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: (on: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className="flex min-h-9 w-fit items-center gap-2.5 text-[13px] font-semibold disabled:opacity-50"
    >
      <span className={`relative h-6 w-10 rounded-full transition-colors duration-150 ${on ? "bg-action" : "bg-ink/15"}`}>
        <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-surface shadow-sm transition-transform duration-150 ${on ? "translate-x-4" : ""}`} />
      </span>
      {on ? "On" : "Off"}
    </button>
  );
}

const HOURS = Array.from({ length: 24 }, (_, h) => h);
function HourPick({ label, value, onChange, error, hint }: { label: string; value: number; onChange: (h: number) => void; error?: string; hint?: string }) {
  return (
    <Labelled label={label} error={error} hint={hint}>
      {(a) => (
        <Select {...a} value={value} onChange={(e) => onChange(Number(e.target.value))}>
          {HOURS.map((h) => (
            <option key={h} value={h}>
              {hourLabel(h)}
            </option>
          ))}
        </Select>
      )}
    </Labelled>
  );
}

/** Naira or a count typed with commas, spaces or ₦: the number, NaN when it isn't one, null when empty. */
const toNumber = (t: string) => {
  const s = t.replace(/[,\s₦]/g, "");
  return s ? Number(s) : null;
};
const num = (t: string) => toNumber(t) ?? NaN;
const show = (n: number | null) => (n == null ? "" : n.toLocaleString("en-NG"));

type Result<E> = { ok: true } | { ok: false; errors: E };

/**
 * A section's form: keeps what's typed, knows whether it differs from what's saved, and shows the save bar
 * only when there is something to save (or it just saved). Errors focus the first field that has one.
 */
function useSettingsForm<D, E extends object>(initial: D, submit: (d: D) => Promise<Result<E>>, savedText = "Saved. The shop uses these from now on.") {
  const [base, setBase] = useState(initial);
  const [value, setValue] = useState(initial);
  const [errors, setErrors] = useState<E>({} as E);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(value) !== JSON.stringify(base);

  const set = (next: D | ((d: D) => D)) => {
    setValue(next);
    setSaved(false);
  };
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const sent = value;
    start(async () => {
      const r = await submit(sent);
      if (r.ok) {
        setErrors({} as E);
        setBase(sent);
        setSaved(true);
        return;
      }
      setErrors(r.errors);
      requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
    });
  };
  const discard = () => {
    setValue(base);
    setErrors({} as E);
  };
  const formError = (errors as { form?: string }).form;

  const bar = (
    <SaveBar dirty={dirty} pending={pending} saved={saved && !dirty} error={formError} savedText={savedText} onDiscard={discard} />
  );
  return { value, set, errors, onSubmit, bar };
}

function SaveBar({ dirty, pending, saved, error, savedText, onDiscard }: { dirty: boolean; pending: boolean; saved: boolean; error?: string; savedText: string; onDiscard: () => void }) {
  const open = dirty || saved || !!error;
  return (
    <div
      className={`fixed inset-x-0 bottom-[calc(57px+env(safe-area-inset-bottom))] z-30 border-t border-line bg-page/95 px-4 py-3 backdrop-blur-sm transition-[opacity,transform] duration-200 lg:sticky lg:bottom-0 lg:-mx-1 lg:rounded-xl lg:border lg:px-4 ${open ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"}`}
      aria-hidden={!open}
    >
      <div className="flex flex-wrap items-center gap-3">
        <p role="status" className={`flex-1 text-[13px] font-medium ${error ? "text-danger" : saved ? "font-semibold text-success" : "text-muted"}`}>
          {error ?? (saved ? savedText : dirty ? "You have changes that aren't saved yet." : "")}
        </p>
        {dirty && (
          <div className="flex gap-2">
            <button type="button" onClick={onDiscard} disabled={pending} tabIndex={open ? 0 : -1} className="btn btn-outline px-4 text-sm">
              Discard
            </button>
            <button type="submit" disabled={pending} tabIndex={open ? 0 : -1} className="btn btn-primary px-4 text-sm disabled:opacity-60">
              {pending ? "Saving…" : "Save changes"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Form({ f, children }: { f: { onSubmit: (e: React.FormEvent<HTMLFormElement>) => void; bar: React.ReactNode }; children: React.ReactNode }) {
  return (
    <form onSubmit={f.onSubmit} noValidate className="flex flex-col gap-5 pb-24 lg:pb-0">
      {children}
      {f.bar}
    </form>
  );
}

/* ---------- Store ---------- */

type StoreErrors = Partial<Record<"address" | "opensAt" | "closesAt" | "form", string>>;
export function StoreForm({ initial }: { initial: { address: string; hours: Hours; pickup: boolean } }) {
  const f = useSettingsForm<typeof initial, StoreErrors>(initial, saveStore);
  const { value: d, set, errors } = f;
  const setHours = (h: Partial<Hours>) => set((x) => ({ ...x, hours: { ...x.hours, ...h } }));
  const toggleDay = (day: number) =>
    setHours({ closedDays: d.hours.closedDays.includes(day) ? d.hours.closedDays.filter((x) => x !== day) : [...d.hours.closedDays, day] });

  return (
    <Form f={f}>
      <SettingsCard title="The store" sub="Where pickups and walk-in repairs go, and when you're there.">
        <Row label="Address" sub="Shown at checkout for pickup, on repair bookings and in the footer.">
          <Labelled label="Store address" error={errors.address}>
            {(a) => <input {...a} value={d.address} onChange={(e) => set({ ...d, address: e.target.value })} autoComplete="off" className="input" />}
          </Labelled>
        </Row>
        <Row label="Opening hours" sub={<>Customers see “{hoursLabel(d.hours)}”.</>}>
          <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
            <HourPick label="Opens at" value={d.hours.opensAt} onChange={(h) => setHours({ opensAt: h })} error={errors.opensAt} />
            <HourPick label="Closes at" value={d.hours.closesAt} onChange={(h) => setHours({ closesAt: h })} error={errors.closesAt} />
          </div>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-[13px] font-bold text-ink-2">Open on</legend>
            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 3, 4, 5, 6, 0].map((day) => (
                <button key={day} type="button" aria-pressed={!d.hours.closedDays.includes(day)} onClick={() => toggleDay(day)} className="chip min-w-12" aria-label={DAYS_LONG[day]}>
                  {DAYS_LONG[day].slice(0, 3)}
                </button>
              ))}
            </div>
          </fieldset>
        </Row>
        <Row label="Pickup from the store" sub="When it's off, checkout offers delivery only.">
          <Switch on={d.pickup} onChange={(pickup) => set({ ...d, pickup })} label="Offer pickup from the store" />
        </Row>
      </SettingsCard>
    </Form>
  );
}

/* ---------- Contact ---------- */

const CONTACT_FIELDS: { name: "whatsapp" | "phone" | "email"; label: string; hint: string; type: string; mode: "tel" | "email" }[] = [
  { name: "whatsapp", label: "WhatsApp number", hint: "Complaints and “Chat with us” open a chat here", type: "tel", mode: "tel" },
  { name: "phone", label: "Phone number", hint: "For calls, shown in the footer", type: "tel", mode: "tel" },
  { name: "email", label: "Email", hint: "Optional", type: "email", mode: "email" },
];

export function ContactForm({ initial }: { initial: ContactDraft }) {
  const f = useSettingsForm<ContactDraft, ContactErrors>(initial, saveContact, "Saved. The footer shows these from now on.");
  const { value: d, set, errors } = f;
  return (
    <Form f={f}>
      <SettingsCard title="Contact" sub="How customers reach you. Shown in the shop's footer.">
        {CONTACT_FIELDS.map((c) => (
          <Row key={c.name} label={c.label} sub={c.hint}>
            <Labelled label={c.label} error={errors[c.name]}>
              {(a) => <input {...a} type={c.type} inputMode={c.mode} value={d[c.name]} onChange={(e) => set({ ...d, [c.name]: e.target.value })} autoComplete="off" className="input sm:max-w-sm" />}
            </Labelled>
          </Row>
        ))}
      </SettingsCard>
      <SettingsCard title="Socials" sub="Type the name, like @volt.ng, or paste the profile link. Leave a box empty to hide it.">
        {SOCIALS.map((s) => (
          <Row key={s.key} label={s.label}>
            <Labelled label={s.label} error={errors[s.key]}>
              {(a) => (
                <input {...a} value={d[s.key]} onChange={(e) => set({ ...d, [s.key]: e.target.value })} autoComplete="off" autoCapitalize="none" spellCheck={false} className="input sm:max-w-sm" />
              )}
            </Labelled>
          </Row>
        ))}
      </SettingsCard>
    </Form>
  );
}

/* ---------- WhatsApp ---------- */

type NotifyErrors = Partial<Record<keyof NotifyDraft | "form", string>>;
const NOTIFY: { key: "placed" | "onTheWay" | "delivered"; label: string; sub: string }[] = [
  { key: "placed", label: "Order placed", sub: "Thanks, the order number and a link to it." },
  { key: "onTheWay", label: "On its way", sub: "The rider's name and the delivery code. For pickup orders: ready at the store." },
  { key: "delivered", label: "Delivered", sub: "Says it arrived, and that they can reply if anything is wrong." },
];

/** What goes out on WhatsApp. Works the same before WhatsApp is connected: messages are logged as not sent. */
export function NotifyForm({ initial, connected }: { initial: NotifyDraft; connected: boolean }) {
  const f = useSettingsForm<NotifyDraft, NotifyErrors>(initial, saveNotify, connected ? "Saved. WhatsApp messages follow these from now on." : "Saved. These apply once WhatsApp is connected.");
  const { value: d, set, errors } = f;
  return (
    <Form f={f}>
      <SettingsCard title="Messages to customers" sub="Sent to the phone number on the order. Each one costs a little: see the setup notes.">
        {NOTIFY.map((n) => (
          <Row key={n.key} label={n.label} sub={n.sub}>
            <Switch on={d[n.key]} onChange={(on) => set({ ...d, [n.key]: on })} label={`Send "${n.label}" on WhatsApp`} />
          </Row>
        ))}
      </SettingsCard>
      <SettingsCard title="Alerts to you" sub="A WhatsApp message to your own phone when a new complaint comes in.">
        <Row label="New complaints" sub="Not for every message: only when a new complaint starts.">
          <Switch on={d.complaintAlerts} onChange={(complaintAlerts) => set({ ...d, complaintAlerts })} label="Alert me about new complaints" />
          {d.complaintAlerts && (
            <div className="sm:max-w-sm">
              <Labelled label="Your WhatsApp number" error={errors.alertTo} hint={d.alertTo.trim() ? "Your own phone, not the shop's WhatsApp API number." : "Alerts start once you add your own number here."}>
                {(a) => <input {...a} value={d.alertTo} onChange={(e) => set({ ...d, alertTo: e.target.value })} inputMode="tel" autoComplete="off" placeholder="0803 412 5590" className="input num" />}
              </Labelled>
            </div>
          )}
        </Row>
      </SettingsCard>
    </Form>
  );
}

/* ---------- Delivery ---------- */

type FeeDraft = Record<keyof Fees, string>;
type DeliveryDraft = { fees: FeeDraft; times: DeliveryTimes };
type DeliveryErrors = Partial<Record<keyof Fees | "cutoff" | "expressCutoff" | "dispatch" | "express" | "form", string>>;

export function DeliveryForm({ fees, times }: { fees: Fees; times: DeliveryTimes }) {
  const initial: DeliveryDraft = { fees: { standard: show(fees.standard), express: show(fees.express), freeFrom: show(fees.freeFrom) }, times };
  const f = useSettingsForm<DeliveryDraft, DeliveryErrors>(initial, (d) =>
    saveDelivery({ standard: num(d.fees.standard), express: num(d.fees.express), freeFrom: num(d.fees.freeFrom) }, d.times),
  );
  const { value: d, set, errors } = f;
  const now = useNow();
  const setFee = (k: keyof Fees, v: string) => set((x) => ({ ...x, fees: { ...x.fees, [k]: v } }));
  const setTime = (t: Partial<DeliveryTimes>) => set((x) => ({ ...x, times: { ...x.times, ...t } }));
  const fee = (k: keyof Fees, label: string, hint: string) => (
    <Labelled label={label} error={errors[k]} hint={hint}>
      {(a) => <input {...a} value={d.fees[k]} onChange={(e) => setFee(k, e.target.value)} inputMode="numeric" autoComplete="off" className="input num" />}
    </Labelled>
  );
  const arrives = now ? standardDeliveryDay(now, d.times) : null;

  return (
    <Form f={f}>
      <SettingsCard title="Delivery fees" sub="Pickup from the store is always free. Orders already placed keep the fee they were charged.">
        <Row label="Fees" sub="Whole naira.">
          <div className="grid gap-4 sm:grid-cols-3">
            {fee("standard", "Standard delivery", "Next day in Lagos, 2 to 4 days elsewhere")}
            {fee("express", "Express delivery", "Lagos, same day")}
            {fee("freeFrom", "Free delivery from", "Cart total where standard is free")}
          </div>
        </Row>
      </SettingsCard>
      <SettingsCard title="Delivery times" sub="When orders leave the store.">
        <Row
          label="Standard delivery"
          sub={arrives && now ? <>An order placed now arrives {relDay(arrives, now)}.</> : "Orders placed before the cutoff go out the next morning."}
        >
          <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
            <HourPick label="Order by" value={d.times.cutoff} onChange={(h) => setTime({ cutoff: h })} error={errors.cutoff} hint="For next-day delivery" />
            <HourPick label="Riders leave at" value={d.times.dispatch} onChange={(h) => setTime({ dispatch: h })} error={errors.dispatch} />
          </div>
        </Row>
        <Row label="Express delivery" sub="Same day in Lagos, within 4 hours.">
          <Switch on={d.times.express} onChange={(express) => setTime({ express })} label="Offer express delivery" />
          {d.times.express && (
            <div className="sm:max-w-[11rem]">
              <HourPick label="Order before" value={d.times.expressCutoff} onChange={(h) => setTime({ expressCutoff: h })} error={errors.expressCutoff} />
            </div>
          )}
        </Row>
      </SettingsCard>
    </Form>
  );
}

/* ---------- Payments ---------- */

type PayDraft = Omit<Payments, "codMax"> & { codMax: string };
type PayErrors = Partial<Record<keyof Payments | "form", string>>;
const PAY: { key: "card" | "transfer" | "cod"; label: string; sub: string }[] = [
  { key: "card", label: "Card", sub: "Visa, Mastercard and Verve, through Paystack." },
  { key: "transfer", label: "Bank transfer", sub: "A one-time account number, through Paystack." },
  { key: "cod", label: "Pay on delivery", sub: "Cash or transfer to the rider at the door." },
];

export function PaymentsForm({ initial, paystack }: { initial: Payments; paystack: boolean }) {
  const f = useSettingsForm<PayDraft, PayErrors>({ ...initial, codMax: show(initial.codMax) }, (d) => savePayments({ ...d, codMax: toNumber(d.codMax) ?? null }));
  const { value: d, set, errors } = f;
  const onCount = PAY.filter((p) => d[p.key]).length;
  return (
    <Form f={f}>
      <SettingsCard title="Ways to pay" sub="What checkout offers. Keep at least one on.">
        {PAY.map((p) => (
          <Row key={p.key} label={p.label} sub={p.sub}>
            <Switch on={d[p.key]} onChange={(on) => set({ ...d, [p.key]: on })} label={`Offer ${p.label.toLowerCase()}`} disabled={d[p.key] && onCount === 1} />
            {p.key === "cod" && d.cod && (
              <div className="sm:max-w-xs">
                <Labelled label="Only for orders up to" error={errors.codMax} hint="Leave it empty for no limit. Above it, customers pay first.">
                  {(a) => <input {...a} value={d.codMax} onChange={(e) => set({ ...d, codMax: e.target.value })} inputMode="numeric" placeholder="No limit" autoComplete="off" className="input num" />}
                </Labelled>
              </div>
            )}
          </Row>
        ))}
      </SettingsCard>
      <SettingsCard title="Paystack" sub="Card and transfer payments go through Paystack.">
        <Row label="Status" sub="The keys live in the site's hosting settings, not here.">
          {paystack ? (
            <span className="flex items-center gap-2 text-sm font-semibold text-success">
              <Icon name="check" size={16} /> Connected
            </span>
          ) : (
            <span className="text-sm text-muted">Not connected yet. Until it is, card and transfer orders are taken but not charged.</span>
          )}
        </Row>
      </SettingsCard>
    </Form>
  );
}

/* ---------- Repairs ---------- */

type RepairDraft = Omit<RepairItem, "price" | "hours"> & { price: string; hours: string };
export function RepairsForm({ initial }: { initial: RepairItem[] }) {
  const f = useSettingsForm<RepairDraft[], RepairErrors>(
    initial.map((r) => ({ ...r, price: show(r.price), hours: String(r.hours) })),
    (list) => saveRepairs(list.map((r) => ({ ...r, price: num(r.price), hours: num(r.hours) }))),
  );
  const { value: list, set, errors } = f;
  const update = (i: number, patch: Partial<RepairDraft>) => set((l) => l.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  const move = (i: number, by: number) =>
    set((l) => {
      const next = [...l];
      const [r] = next.splice(i, 1);
      next.splice(i + by, 0, r);
      return next;
    });

  return (
    <Form f={f}>
      <SettingsCard title="Repairs price list" sub="What customers pick from on the repairs page. A price of 0 shows “Priced after a look”.">
        <ul className="flex flex-col divide-y divide-line">
          {list.map((r, i) => {
            const e = errors.rows?.[i] ?? {};
            const name = r.label.trim() || `Repair ${i + 1}`;
            return (
              <li key={i} className={`flex flex-col gap-3 px-4 py-4 lg:px-6 ${r.hidden ? "opacity-70" : ""}`} aria-label={name}>
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,0.7fr)]">
                  <Labelled label="Fault" error={e.label}>
                    {(a) => <input {...a} value={r.label} onChange={(ev) => update(i, { label: ev.target.value })} autoComplete="off" className="input" />}
                  </Labelled>
                  <Labelled label="Price" error={e.price}>
                    {(a) => <input {...a} value={r.price} onChange={(ev) => update(i, { price: ev.target.value })} inputMode="numeric" autoComplete="off" className="input num" />}
                  </Labelled>
                  <Labelled label="Hours" error={e.hours}>
                    {(a) => <input {...a} value={r.hours} onChange={(ev) => update(i, { hours: ev.target.value })} inputMode="numeric" autoComplete="off" className="input num" />}
                  </Labelled>
                </div>
                <div className="flex flex-wrap items-end gap-3">
                  <div className="min-w-48 flex-1">
                    <Labelled label="Note (optional)">
                      {(a) => <input {...a} value={r.note} onChange={(ev) => update(i, { note: ev.target.value })} placeholder="Shown instead of the price, like “Free diagnosis first”" autoComplete="off" className="input" />}
                    </Labelled>
                  </div>
                  <div className="flex items-center gap-1">
                    <Switch on={!r.hidden} onChange={(on) => update(i, { hidden: !on })} label={`Show ${name}`} />
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${name} up`} className="grid h-9 w-9 place-items-center rounded-md text-muted hover:bg-plate disabled:opacity-30">
                      <Icon name="down" size={16} className="rotate-180" />
                    </button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label={`Move ${name} down`} className="grid h-9 w-9 place-items-center rounded-md text-muted hover:bg-plate disabled:opacity-30">
                      <Icon name="down" size={16} />
                    </button>
                    <button type="button" onClick={() => set((l) => l.filter((_, k) => k !== i))} aria-label={`Delete ${name}`} className="grid h-9 w-9 place-items-center rounded-md text-muted hover:bg-plate hover:text-danger">
                      <Icon name="trash" size={16} />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="px-4 py-3 lg:px-6">
          <button type="button" onClick={() => set((l) => [...l, { id: "", label: "", price: "", hours: "1", note: "", hidden: false }])} className="btn btn-outline px-4 text-sm">
            <Icon name="plus" size={15} /> Add a repair
          </button>
        </div>
      </SettingsCard>
    </Form>
  );
}

/* ---------- Products ---------- */

type ProductsDraft = { newMonths: string; usedMonths: string; lowStock: string };
type ProductsErrors = Partial<Record<"newMonths" | "usedMonths" | "lowStock" | "form", string>>;
export function ProductsForm({ warranty, lowStock }: { warranty: Warranty; lowStock: number }) {
  const f = useSettingsForm<ProductsDraft, ProductsErrors>(
    { newMonths: String(warranty.newMonths), usedMonths: String(warranty.usedMonths), lowStock: String(lowStock) },
    (d) => saveProducts({ newMonths: num(d.newMonths), usedMonths: num(d.usedMonths) }, num(d.lowStock)),
  );
  const { value: d, set, errors } = f;
  const months = (k: "newMonths" | "usedMonths", label: string) => {
    const n = toNumber(d[k]);
    return (
      <Labelled label={label} error={errors[k]} hint={n != null && Number.isInteger(n) && n >= 0 ? `Shows as “${warrantyText(n)}”` : "Months"}>
        {(a) => <input {...a} value={d[k]} onChange={(e) => set({ ...d, [k]: e.target.value })} inputMode="numeric" autoComplete="off" className="input num" />}
      </Labelled>
    );
  };
  return (
    <Form f={f}>
      <SettingsCard title="Warranty" sub="Shown on product pages and in the cart. Orders already placed keep theirs.">
        <Row label="Months of warranty" sub="Brand new devices, and UK used (both grades).">
          <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
            {months("newMonths", "Brand new")}
            {months("usedMonths", "UK used")}
          </div>
        </Row>
      </SettingsCard>
      <SettingsCard title="Stock" sub="For the console only. Customers never see this.">
        <Row label="Low stock" sub="A product or option is marked low when this many or fewer are on sale.">
          <div className="sm:max-w-[11rem]">
            <Labelled label="Low at" error={errors.lowStock} hint="Units on sale">
              {(a) => <input {...a} value={d.lowStock} onChange={(e) => set({ ...d, lowStock: e.target.value })} inputMode="numeric" autoComplete="off" className="input num" />}
            </Labelled>
          </div>
        </Row>
      </SettingsCard>
    </Form>
  );
}

/* ---------- Access ---------- */

export type TeamMember = { id: string; name: string; phone: string; you: boolean };

/** Your own sign-in, a way to sign out everywhere else, and anyone else you've let in. */
export function AccessPanel({ team }: { team: TeamMember[] }) {
  const me = team.find((m) => m.you);
  const others = team.filter((m) => !m.you);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-col gap-5">
      <SettingsCard title="Your sign-in" sub="The console opens for this account.">
        <Row label={me?.name || "You"} sub={me?.phone ? <span className="num">{me.phone}</span> : undefined}>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await signOutOtherDevices();
                  if (r.ok) setDone(true);
                })
              }
              className="btn btn-outline w-fit px-4 text-sm disabled:opacity-60"
            >
              <Icon name="logout" size={15} /> {pending ? "Signing out…" : "Sign out on other devices"}
            </button>
            <p role="status" className="text-[13px] text-muted">
              {done ? "Done. Only this device is signed in now." : "For a lost phone or a computer someone else uses. This device stays signed in."}
            </p>
          </div>
        </Row>
      </SettingsCard>

      <SettingsCard title="Others with access" sub="Anyone here can open the console, move orders and repairs, and change these settings.">
        {others.length > 0 && (
          <ul className="divide-y divide-line">
            {others.map((m) => (
              <TeamRow key={m.id} m={m} />
            ))}
          </ul>
        )}
        <details className="group" open={others.length > 0 || undefined}>
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 text-sm font-semibold lg:px-6 [&::-webkit-details-marker]:hidden">
            <Icon name="plus" size={15} />
            {others.length ? "Give someone else access" : "Just you for now. Give someone access"}
          </summary>
          <div className="px-4 pb-4 lg:px-6">
            <AddStaffForm />
          </div>
        </details>
      </SettingsCard>
    </div>
  );
}

/** One person with access, with a two-step remove so nobody loses access by a slip. */
export function TeamRow({ m }: { m: TeamMember }) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const who = m.name || m.phone;
  return (
    <li className="flex flex-col gap-2 px-4 py-3 lg:px-6">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <span className="flex min-w-0 flex-col">
          <span className="text-sm font-semibold">{m.name || "No name yet"}</span>
          <span className="num text-[13px] text-muted">{m.phone}</span>
        </span>
        {!asking && (
          <button type="button" onClick={() => setAsking(true)} className="btn btn-outline shrink-0 px-4 text-sm">
            Remove
          </button>
        )}
      </div>
      {asking && (
        <div role="group" aria-label={`Remove ${who}`} className="flex flex-col gap-2.5 rounded-[10px] bg-ground px-3.5 py-3">
          <p className="text-sm text-ink-2">{who} will lose console access straight away. Their orders and account stay. You can add them back later.</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setAsking(false)} className="btn btn-outline px-4 text-sm">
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
              className="btn btn-danger px-4 text-sm disabled:opacity-60"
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

/** Adds someone by the phone number or Google email they sign in with. */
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
      <button type="submit" disabled={pending} className="btn btn-outline shrink-0 px-4 text-sm disabled:opacity-60 sm:mt-[26px]">
        {pending ? "Adding…" : "Add to staff"}
      </button>
    </form>
  );
}

/* ---------- Appearance ---------- */

const THEMES: { id: ConsoleTheme; label: string; sub: string; icon: "sun" | "moon" | "monitor" }[] = [
  { id: "dark", label: "Dark", sub: "Dark grey, easy on the eyes", icon: "moon" },
  { id: "light", label: "Light", sub: "White, for bright rooms", icon: "sun" },
  { id: "system", label: "Match this device", sub: "Follows the phone or computer", icon: "monitor" },
];

export function AppearancePanel() {
  const { theme, pick } = useConsoleTheme();
  return (
    <SettingsCard title="Theme" sub="How the console looks on this device. The shop isn't affected.">
      <div role="radiogroup" aria-label="Theme" className="grid gap-3 p-4 sm:grid-cols-3 lg:px-6">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={theme === t.id}
            onClick={() => pick(t.id)}
            className={`flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-colors ${theme === t.id ? "border-ink bg-ground" : "border-line hover:bg-ground"}`}
          >
            <span className="flex w-full items-center justify-between">
              <Icon name={t.icon} size={18} />
              {theme === t.id && (
                <span className="grid h-5 w-5 place-items-center rounded-full bg-action text-on-action">
                  <Icon name="check" size={12} strokeWidth={2.6} />
                </span>
              )}
            </span>
            <span className="text-sm font-semibold">{t.label}</span>
            <span className="text-[13px] text-muted">{t.sub}</span>
          </button>
        ))}
      </div>
    </SettingsCard>
  );
}
