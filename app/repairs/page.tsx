"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Footer, MobileActionBar, MobileBar, MobileTabBar, SiteHeader } from "@/components/chrome";
import { Icon, IconName } from "@/components/icons";
import { fullSlots, naira, repairModels, repairSlots, STORE_ADDRESS } from "@/lib/data";
import { hoursLabel } from "@/lib/shop-settings";
import { useStoreInfo } from "@/lib/store-info";
import { addDays, atTime, clock, shortDate, weekday } from "@/lib/dates";
import { makeId } from "@/lib/ids";
import { record } from "@/lib/sync";
import { useNow } from "@/lib/persisted";
import { RepairBooking, repairStore } from "@/lib/repairs";
import { isNigerianPhone } from "@/lib/validate";

type Device = "phone" | "laptop" | "tablet";

export default function RepairsPage() {
  const router = useRouter();
  const [device, setDevice] = useState<Device>("phone");
  const [model, setModel] = useState("iPhone 13 Pro");
  const [problemChoice, setProblem] = useState<string>("screen");
  const info = useStoreInfo();
  const repairProblems = info.repairs.filter((r) => !r.hidden);
  const storeAddress = info.contact.address ?? `${STORE_ADDRESS}, Lagos`;
  const [method, setMethod] = useState<"walkin" | "pickup">("walkin");
  const now = useNow();
  const [dayChoice, setDay] = useState(0);
  const [slotChoice, setSlot] = useState<string | null>(null);
  const [contact, setContact] = useState({ name: "", phone: "", address: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof contact, string>>>({});
  const formRef = useRef<HTMLDivElement>(null);

  const days = useMemo(() => (now ? Array.from({ length: 5 }, (_, k) => addDays(now, k)) : []), [now]);
  const isOpenOn = (d: number, s: string) => {
    if (fullSlots.has(s) && d === 0) return false;
    if (!now || d !== 0) return true;
    return atTime(now, s).getTime() - now.getTime() > 45 * 60 * 1000;
  };
  // Today with no times left moves to tomorrow; a taken or passed time moves to the first open one.
  const day = dayChoice === 0 && now && repairSlots.every((s) => !isOpenOn(0, s)) ? 1 : dayChoice;
  const isOpen = (s: string) => isOpenOn(day, s);
  const openSlots = repairSlots.filter(isOpen);
  const slot = now ? (slotChoice && openSlots.includes(slotChoice) ? slotChoice : (openSlots[0] ?? null)) : null;

  // A fault the owner has since taken off the list falls back to the first one.
  const p = repairProblems.find((x) => x.id === problemChoice) ?? repairProblems[0];
  const problem = p.id;
  const pickupFee = method === "pickup" ? 3_000 : 0;
  const when = days[day];
  const dayName = when ? (day === 0 ? "today" : day === 1 ? "tomorrow" : `${weekday(when)} ${shortDate(when)}`) : "";
  const readyBy = when && slot && p.hours ? clock(new Date(atTime(when, slot).getTime() + p.hours * 3600_000)) : null;
  const canBook = !!when && !!slot;

  const setField = (k: keyof typeof contact) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setContact((c) => ({ ...c, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const book = () => {
    if (!when || !slot) return;
    const e: typeof errors = {};
    if (contact.name.trim().length < 2) e.name = "Enter your name.";
    if (!isNigerianPhone(contact.phone)) e.phone = "Enter an 11-digit phone number, like 0803 412 5590.";
    if (method === "pickup" && contact.address.trim().length < 5) e.address = "Enter the address the rider should collect from.";
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    const id = makeId("REP");
    const pad = (n: number) => String(n).padStart(2, "0");
    const booking: RepairBooking = {
        id,
        name: contact.name.trim(),
        phone: contact.phone.trim(),
        device: model,
        problem: p.label,
        price: p.price ? p.price + pickupFee : 0,
        method,
        address: method === "pickup" ? contact.address.trim() : undefined,
        day: `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}`,
        slot,
        ready: readyBy ?? "",
        bookedAt: new Date().toISOString(),
    };
    repairStore.set((prev) => [booking, ...prev]);
    record("/api/repairs", booking);
    router.push(`/repairs/booked/${id}`);
  };

  const bookLabel = canBook ? `Book for ${dayName}, ${slot}` : "Pick a time";

  return (
    <>
      <SiteHeader />
      <MobileBar title="Repairs" />
      <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 pb-16 pt-2 md:gap-8 md:px-8 md:pb-24 md:pt-7">
        {/* Bento hero */}
        <section className="flex flex-col gap-4 lg:flex-row">
          <div className="relative flex min-h-[220px] flex-1 overflow-hidden rounded-[24px] bg-ink p-5 text-white md:min-h-[340px] md:p-11">
            <div className="relative z-10 flex max-w-[58%] flex-col gap-3 md:max-w-[460px] md:gap-4">
              <span className="label text-white/70">Repair lab</span>
              <h1 className="font-display text-[22px] font-bold leading-[1.15] tracking-[-0.03em] md:text-[46px] md:leading-[1.1]">
                Fixed properly, usually the same day.
              </h1>
              <p className="hidden text-base font-medium leading-6 text-white/75 md:block">
                Screens, batteries, charging ports and water damage for phones and laptops. You see the price before you book.
              </p>
              <div className="flex flex-col gap-1.5 md:hidden">
                {["2–4 hours", "90-day warranty", "Pay after the fix"].map((c) => (
                  <span key={c} className="tag w-fit border border-white/25 text-white">
                    {c}
                  </span>
                ))}
              </div>
            </div>
            <div className="absolute -right-8 top-6 h-[200px] w-[160px] md:right-6 md:top-2 md:h-[340px] md:w-[300px]">
              <Image src="/products/cracked-phone.webp" alt="Phone with a cracked screen" fill preload sizes="300px" className="object-contain" />
            </div>
          </div>
          <div className="hidden w-[480px] flex-col gap-4 lg:flex">
            {(
              [
                ["clock", "2 to 4 hours", "Most screen and battery repairs, while you wait or run errands"],
                ["shield", "90-day warranty", "On parts and labour. If it fails again, we fix it free"],
                ["wallet", "Pay after the fix", "Nothing to pay when you book. Diagnosis is free"],
              ] as [IconName, string, string][]
            ).map(([icon, t, s]) => (
              <div key={t} className="card flex flex-1 items-center gap-4 px-[22px]">
                <span className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-[10px] border border-line">
                  <Icon name={icon} size={20} />
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="font-display text-[17px] font-semibold">{t}</span>
                  <span className="text-[13px] font-medium leading-[18px] text-muted">{s}</span>
                </span>
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
          <div className="flex min-w-0 flex-1 flex-col gap-3.5 md:gap-4">
            <h2 className="hidden font-display text-4xl font-bold tracking-[-0.03em] md:block">Book a repair</h2>

            <Step n={1} title="Your device">
              <div className="grid grid-cols-3 gap-2 md:gap-2.5">
                {(
                  [
                    ["phone", "Phone"],
                    ["laptop", "Laptop"],
                    ["tablet", "Tablet"],
                  ] as [Device, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={device === id}
                    onClick={() => {
                      setDevice(id);
                      setModel(repairModels[id][0]);
                    }}
                    className="option flex items-center justify-center gap-2 py-3 text-sm font-bold md:py-3.5 md:text-[15px]"
                  >
                    <Icon name={id} size={18} />
                    {label}
                  </button>
                ))}
              </div>
              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-bold">Model</span>
                <span className="relative">
                  <Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                  <select value={model} onChange={(e) => setModel(e.target.value)} className="input appearance-none pl-11 pr-10">
                    {repairModels[device].map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                  <Icon name="down" size={18} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted" />
                </span>
              </label>
            </Step>

            <Step n={2} title="What’s wrong?">
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-2.5">
                {repairProblems.map((x) => (
                  <button key={x.id} type="button" aria-pressed={problem === x.id} onClick={() => setProblem(x.id)} className="option flex flex-col gap-0.5 px-3.5 py-3">
                    <span className="text-sm font-bold">{x.label}</span>
                    <span className="num text-xs font-medium text-muted">{x.note || (x.price ? `${naira(x.price)} · ${x.hours} hr${x.hours === 1 ? "" : "s"}` : "Priced after a look")}</span>
                  </button>
                ))}
              </div>
            </Step>

            <Step n={3} title="Drop it off or we pick it up">
              <div className="grid gap-2 md:grid-cols-2 md:gap-2.5">
                <Method icon="store" on={method === "walkin"} onClick={() => setMethod("walkin")} title="Walk in" sub={`${storeAddress} · ${hoursLabel(info.hours)}`} price="Free" />
                <Method icon="truck" on={method === "pickup"} onClick={() => setMethod("pickup")} title="We pick it up" sub="A rider collects and returns it" price={naira(3_000)} />
              </div>
            </Step>

            <Step n={4} title="Pick a time">
              <div className="grid grid-cols-4 gap-2 md:grid-cols-5 md:gap-2.5">
                {days.length === 0
                  ? Array.from({ length: 5 }).map((_, k) => <span key={k} className={`skeleton h-[62px] rounded-[10px] ${k === 4 ? "hidden md:block" : ""}`} />)
                  : days.map((d, k) => {
                      const on = k === day;
                      return (
                        <button
                          key={k}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setDay(k)}
                          className={`flex flex-col items-center gap-0.5 rounded-[10px] border py-2.5 transition md:py-3 ${on ? "border-ink bg-ink text-white" : "border-line bg-surface hover:border-ink/25"} ${k === 4 ? "hidden md:flex" : ""}`}
                        >
                          <span className={`text-xs font-medium ${on ? "text-white/70" : "text-muted"}`}>{k === 0 ? "Today" : weekday(d)}</span>
                          <span className="text-[15px] font-bold">
                            <span className="md:hidden">{d.getDate()}</span>
                            <span className="hidden md:inline">{shortDate(d)}</span>
                          </span>
                        </button>
                      );
                    })}
              </div>
              <div className="grid grid-cols-3 gap-2 md:grid-cols-6 md:gap-2.5">
                {repairSlots.map((s) => {
                  const open = isOpen(s);
                  const on = slot === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      disabled={!open}
                      aria-pressed={on}
                      onClick={() => setSlot(s)}
                      className={`num min-h-11 rounded-[10px] border py-3 text-sm font-bold transition ${on ? "border-ink bg-ink text-white" : "border-line bg-surface hover:border-ink/25"} disabled:cursor-not-allowed disabled:text-[#B0B2B8] disabled:line-through disabled:hover:border-line`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
              {day === 0 && <p className="text-[13px] font-medium text-muted">Crossed-out times are full or have passed. Walk-ins are still welcome if you can wait.</p>}
            </Step>

            <Step n={5} title="Your details">
              <div ref={formRef} className="flex flex-col gap-3.5">
                <div className="grid gap-3.5 md:grid-cols-2">
                  <RField label="Full name" name="name" value={contact.name} onChange={setField("name")} error={errors.name} autoComplete="name" placeholder="Adaeze Okafor" />
                  <RField label="Phone number for updates" name="phone" type="tel" inputMode="tel" value={contact.phone} onChange={setField("phone")} error={errors.phone} autoComplete="tel" placeholder="0803 412 5590" />
                </div>
                {method === "pickup" && (
                  <RField label="Pickup address" name="address" value={contact.address} onChange={setField("address")} error={errors.address} autoComplete="street-address" placeholder="14 Herbert Macaulay Way, Yaba" />
                )}
              </div>
            </Step>
          </div>

          <aside className="card hidden w-[440px] shrink-0 flex-col gap-4 px-7 py-7 lg:sticky lg:top-[100px] lg:flex">
            <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em]">Your repair</h2>
            <dl className="flex flex-col gap-3 text-[15px]">
              {(
                [
                  ["Device", model],
                  ["Problem", p.label],
                  ["Drop-off", method === "walkin" ? `Walk in · ${STORE_ADDRESS}` : "Rider pickup"],
                  ["When", when && slot ? `${day === 0 ? "Today" : day === 1 ? "Tomorrow" : weekday(when)}, ${shortDate(when)} · ${slot}` : "Pick a time"],
                  ["Ready by", readyBy ? `About ${readyBy}${day === 0 ? " today" : ""}` : p.hours ? "—" : "After diagnosis"],
                ] as [string, string][]
              ).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="font-medium text-muted">{k}</dt>
                  <dd className="text-right font-bold">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="flex items-center justify-between border-t border-line pt-4">
              <span className="flex flex-col">
                <span className="text-[17px] font-bold">Price</span>
                <span className="text-xs font-medium text-muted">{p.price ? `Parts, fitting and test${pickupFee ? " + pickup" : ""}` : "We’ll quote after a free check"}</span>
              </span>
              <span className="num font-display text-[28px] font-bold">{p.price ? naira(p.price + pickupFee) : "Free check"}</span>
            </div>
            <button onClick={book} disabled={!canBook} className="btn btn-primary py-[18px] text-base disabled:opacity-50">
              {bookLabel}
            </button>
            <p className="flex items-start gap-2.5 rounded-[10px] border border-line px-3.5 py-3 text-[13px] font-medium leading-[19px] text-ink-2">
              <Icon name="wallet" size={16} className="mt-0.5 shrink-0" />
              No payment now. You pay after we fix it and you’ve checked it.
            </p>
          </aside>
        </div>

        <section className="flex flex-col gap-4 md:gap-5">
          <h2 className="font-display text-[22px] font-bold tracking-[-0.02em] md:text-[28px]">How it works</h2>
          <ol className="grid gap-3 md:grid-cols-3 md:gap-4">
            {[
              ["1", "Book in a minute", "Choose your device, the problem and a time. You see the price upfront."],
              ["2", "We check it first", "A technician confirms the fault in front of you. If the price changes, you decide before we start."],
              ["3", "Fixed and tested", "We run the same 40-point check we use on every phone we sell, then you pay."],
            ].map(([n, t, s]) => (
              <li key={n} className="card flex flex-col gap-2.5 px-6 py-6">
                <span className="grid h-6 w-6 place-items-center rounded-[6px] bg-ink text-xs font-bold text-white" aria-label={`Step ${n}`}>{n}</span>
                <span className="font-display text-[19px] font-semibold tracking-[-0.02em]">{t}</span>
                <span className="text-[15px] font-medium leading-[23px] text-ink-2">{s}</span>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <Footer room="both" />

      <MobileActionBar aboveTabs>
        <div className="mb-2.5 flex items-center justify-between text-[13px] font-medium text-muted">
          <span className="truncate">
            {p.label}
            {slot && dayName ? ` · ${dayName} ${slot}` : ""}
          </span>
          <span className="num font-display text-base font-bold text-ink">{p.price ? naira(p.price + pickupFee) : "Free check"}</span>
        </div>
        <button onClick={book} disabled={!canBook} className="btn btn-primary w-full py-4 text-base disabled:opacity-50">
          {canBook ? "Book repair · pay after the fix" : "Pick a time"}
        </button>
      </MobileActionBar>
      <MobileTabBar />
    </>
  );
}

function RField({ label, error, ...props }: { label: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = `r-${props.name}`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-bold">
        {label}
      </label>
      <input id={id} className="input" aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} {...props} />
      {error && (
        <p id={`${id}-err`} className="text-[13px] font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="card flex flex-col gap-3.5 px-4 py-4 md:gap-4 md:px-7 md:py-6">
      <h3 className="flex items-center gap-3">
        <span className="grid h-6 w-6 place-items-center rounded-[6px] bg-ink text-xs font-bold text-white">{n}</span>
        <span className="font-display text-[17px] font-semibold tracking-[-0.02em] md:text-xl">{title}</span>
      </h3>
      {children}
    </section>
  );
}

function Method({ icon, on, onClick, title, sub, price }: { icon: IconName; on: boolean; onClick: () => void; title: string; sub: string; price: string }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className="option flex items-center gap-3 px-4 py-4">
      <Icon name={icon} size={20} />
      <span className="flex flex-1 flex-col gap-0.5">
        <span className="text-[15px] font-bold">{title}</span>
        <span className="text-xs font-medium text-muted">{sub}</span>
      </span>
      <span className={`num text-sm font-bold ${price === "Free" ? "text-success" : ""}`}>{price}</span>
    </button>
  );
}
