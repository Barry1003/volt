"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Footer, SiteHeader } from "@/components/chrome";
import { Icon, IconName } from "@/components/icons";
import { naira, STORE_ADDRESS } from "@/lib/data";
import { atTime, shortDate, weekday } from "@/lib/dates";

export function Booked() {
  const { id } = useParams<{ id: string }>();
  const q = useSearchParams();
  const [copied, setCopied] = useState(false);

  const device = q.get("device") ?? "Your device";
  const problem = q.get("problem") ?? "Repair";
  const price = Number(q.get("price") ?? 0);
  const method = q.get("method") === "pickup" ? "pickup" : "walkin";
  const slot = q.get("slot") ?? "";
  const ready = q.get("ready");
  const dayIso = q.get("day");
  const day = dayIso ? new Date(dayIso) : null;
  const today = new Date();
  const sameDay = day && day.toDateString() === today.toDateString();
  const whenText = day ? `${sameDay ? "Today" : weekday(day)}, ${shortDate(day)} · ${slot}` : slot;

  const rows: [IconName, string, string][] = [
    ["calendar", whenText, ready ? `Ready by about ${ready}. We’ll text you when it’s done.` : "We’ll text you the quote after a free check."],
    method === "walkin" ? ["pin", STORE_ADDRESS, "Walk in and ask for the repair desk"] : ["truck", "Rider pickup", "The rider calls 30 minutes before arriving"],
    ["phone", `${device} · ${problem.toLowerCase()}`, price ? `${naira(price + (method === "pickup" ? 3000 : 0))}, paid after the fix and your check` : "Free diagnosis first"],
  ];

  const addToCalendar = () => {
    if (!day) return;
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
        <span className="grid h-14 w-14 animate-scale-in place-items-center rounded-full bg-action md:h-[72px] md:w-[72px]">
          <Icon name="check" size={30} strokeWidth={2.6} />
        </span>
        <h1 className="animate-fade-up font-display text-[30px] font-bold tracking-[-0.03em] md:text-5xl">Repair booked</h1>
        <p className="animate-fade-up text-center text-[15px] font-medium leading-[23px] text-ink-2 [animation-delay:80ms] md:text-[17px] md:leading-[27px]">
          We’ve saved your slot and sent the details by text. Bring your device and its passcode, or remove the passcode before you come.
        </p>
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(id);
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            } catch {}
          }}
          className="flex items-center gap-2.5 rounded-full border border-black/10 bg-white py-2.5 pl-4 pr-3"
          aria-label="Copy ticket number"
        >
          <span className="font-mono text-[11px] tracking-[0.14em] text-muted-2">TICKET</span>
          <span className="font-mono text-[15px] tracking-[0.04em]">{id}</span>
          <span className="text-xs font-bold text-accent">{copied ? "Copied" : <Icon name="copy" size={16} className="text-muted" />}</span>
        </button>

        <section className="card w-full animate-fade-up overflow-hidden [animation-delay:160ms]">
          {rows.map(([icon, a, b], k) => (
            <div key={a} className={`flex items-center gap-4 px-4 py-4 md:px-6 md:py-[18px] ${k ? "border-t border-black/[0.08]" : ""}`}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ground">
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
          <Link href="/" className="btn btn-outline flex-1 py-4 text-base">
            Back to the shop
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
