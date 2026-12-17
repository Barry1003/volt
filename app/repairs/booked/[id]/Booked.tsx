"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Footer, HelpLink, MobileTabBar, SiteHeader } from "@/components/chrome";
import { Icon, IconName } from "@/components/icons";
import { naira, STORE_ADDRESS } from "@/lib/data";
import { atTime, shortDate, weekday } from "@/lib/dates";
import { useIsClient } from "@/lib/persisted";
import { repairStore } from "@/lib/repairs";

export function Booked() {
  const { id } = useParams<{ id: string }>();
  const bookings = repairStore.use();
  const ready = useIsClient();
  const [copied, setCopied] = useState(false);
  const b = bookings.find((x) => x.id === id);

  if (!ready) return <main className="min-h-screen" />;
  if (!b) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="font-display text-2xl font-bold">We couldn’t find repair {id}</h1>
        <p className="font-medium text-muted">Bookings are kept on the device they were made on. Book again, or walk in to {STORE_ADDRESS}.</p>
        <Link href="/repairs" className="btn btn-primary mt-2 px-6 py-3.5 text-sm">
          Book a repair
        </Link>
      </main>
    );
  }

  const { device, problem, price, method, slot, ready: readyAt } = b;
  const [y, m, d] = b.day.split("-").map(Number);
  const day = new Date(y, m - 1, d);
  const today = new Date();
  const sameDay = day.toDateString() === today.toDateString();
  const whenText = `${sameDay ? "Today" : weekday(day)}, ${shortDate(day)} · ${slot}`;

  const rows: [IconName, string, string][] = [
    ["calendar", whenText, readyAt ? `Ready by about ${readyAt}. We’ll text ${b.phone} when it’s done.` : `We’ll text the quote to ${b.phone} after a free check.`],
    method === "walkin" ? ["pin", STORE_ADDRESS, "Walk in and ask for the repair desk"] : ["truck", `Rider pickup · ${b.address ?? ""}`, `The rider calls ${b.phone} 30 minutes before arriving`],
    ["phone", `${device} · ${problem.toLowerCase()}`, price ? `${naira(price)}, paid after the fix and your check` : "Free diagnosis first"],
  ];

  const addToCalendar = () => {
    const start = atTime(day, slot);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//volt//repairs//EN",
      "BEGIN:VEVENT",
      `UID:${id}@volt`,
      `DTSTAMP:${f(new Date())}`,
      `DTSTART:${f(start)}`,
      `DTEND:${f(end)}`,
      `SUMMARY:volt. repair ${id} · ${device}`,
      `LOCATION:${method === "walkin" ? STORE_ADDRESS + ", Lagos" : "Rider pickup"}`,
      `DESCRIPTION:${problem}. Bring your device and its passcode.`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `volt-repair-${id}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col items-center gap-5 px-4 pb-16 pt-10 md:gap-6 md:pb-28 md:pt-[72px]">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-action md:h-[72px] md:w-[72px]">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="draw-check" aria-hidden>
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
        <h1 className="font-display text-[30px] font-bold tracking-[-0.03em] md:text-5xl">Repair booked</h1>
        <p className="text-center text-[15px] font-medium leading-[23px] text-ink-2 md:text-[17px] md:leading-[27px]">
          Thanks, {b.name.split(" ")[0]}. Your slot is saved. Bring your device and its passcode, or remove the passcode before you come.
        </p>
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(id);
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            } catch {}
          }}
          className="flex min-h-11 items-center gap-2.5 rounded-[10px] border border-line bg-surface py-2.5 pl-4 pr-3 transition hover:border-ink/25"
          aria-label="Copy ticket number"
        >
          <span className="text-[13px] font-semibold text-muted-2">Ticket</span>
          <span className="font-mono text-[15px] tracking-[0.04em]">{id}</span>
          <span className="text-xs font-bold text-ink-2">{copied ? "Copied" : <Icon name="copy" size={16} className="text-muted" />}</span>
        </button>

        <section className="card print-up w-full overflow-hidden [animation-delay:120ms]">
          {rows.map(([icon, a, b], k) => (
            <div key={a} className={`flex items-center gap-4 px-4 py-4 md:px-6 md:py-[18px] ${k ? "border-t border-line" : ""}`}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] border border-line">
                <Icon name={icon} size={20} />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="text-[15px] font-bold md:text-base">{a}</span>
                <span className="text-[13px] font-medium text-muted md:text-sm">{b}</span>
              </span>
            </div>
          ))}
        </section>

        <div className="flex w-full flex-col gap-3 md:flex-row">
          <button onClick={addToCalendar} className="btn btn-primary flex-1 py-4 text-base">
            Add to calendar
          </button>
          <Link href="/shop" className="btn btn-outline flex-1 py-4 text-base">
            Back to the shop
          </Link>
        </div>
        <HelpLink orderId={id} kind="repair" />
      </main>
      <Footer />
      <MobileTabBar />
    </>
  );
}
