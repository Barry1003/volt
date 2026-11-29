"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { MobileBar, SiteHeader } from "@/components/chrome";
import { DeliveryMap } from "@/components/DeliveryMap";
import { Icon, IconName } from "@/components/icons";
import { Order, useCart } from "@/lib/cart";
import { getProduct, naira, STORE_ADDRESS } from "@/lib/data";
import { clock } from "@/lib/dates";

/**
 * Live order tracking.
 * There is no backend yet, so the trip is simulated: the rider leaves the store and reaches the
 * customer over TRIP_MS, scaled to the real trip time (TRIP_MIN) shown on screen.
 * To go live, replace useTrip() with your delivery provider's location updates.
 */
const TRIP_MS = 90_000;
const TRIP_MIN = 26;

type Phase = "packing" | "pickup" | "enroute" | "arriving" | "delivered";

function useTrip(run: boolean) {
  const [t, setT] = useState(0);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => setT(Math.min(1, (Date.now() - startedAt) / TRIP_MS)), 250);
    return () => clearInterval(id);
  }, [run, startedAt]);
  const phase: Phase = t < 0.06 ? "packing" : t < 0.14 ? "pickup" : t < 0.9 ? "enroute" : t < 1 ? "arriving" : "delivered";
  const route = t < 0.14 ? 0 : t < 0.9 ? ease((t - 0.14) / 0.76) * 0.96 : t < 1 ? 0.96 + ((t - 0.9) / 0.1) * 0.04 : 1;
  return { t, phase, route, replay: () => (setStartedAt(Date.now()), setT(0)) };
}
const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

const demoOrder: Order = {
  id: "demo",
  name: "Adaeze Okafor",
  email: "adaeze.okafor@gmail.com",
  phone: "0803 412 5590",
  area: "Yaba",
  street: "14 Herbert Macaulay Way",
  speed: "standard",
  method: "card",
  items: (["iphone-15-pro-max", "macbook-air-m2"] as const).map((slug) => {
    const p = getProduct(slug)!;
    return { id: slug, slug, name: p.name, brand: p.brand, kind: p.kind, variant: `${p.colors[0].name} · ${p.storage}`, grade: "Excellent", price: p.price, qty: 1, image: p.image, care: slug === "iphone-15-pro-max" };
  }),
  subtotal: 2_275_000,
  delivery: 0,
  total: 2_275_000,
};

export default function TrackPage() {
  const { id } = useParams<{ id: string }>();
  const { order, ready } = useCart();
  const o = id === "demo" ? demoOrder : order && order.id === id ? order : null;
  const pickup = o?.speed === "pickup";
  const trip = useTrip(!!o && !pickup);
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);

  if (!ready) return <main className="min-h-screen" />;
  if (!o) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="font-display text-2xl font-bold">We couldn’t find order {id}</h1>
        <p className="font-medium text-muted">Check the order number in your receipt, or see how tracking works on a sample order.</p>
        <div className="mt-2 flex gap-3">
          <Link href="/order/demo/track" className="btn btn-primary px-6 py-3.5 text-sm">
            Open a sample order
          </Link>
          <Link href="/" className="btn btn-outline px-6 py-3.5 text-sm">
            Back to the shop
          </Link>
        </div>
      </main>
    );
  }

  const placed = o.placedAt ? new Date(o.placedAt) : now ?? new Date();
  const at = (min: number) => clock(new Date(placed.getTime() + min * 60_000));
  const minsLeft = Math.max(1, Math.ceil(TRIP_MIN * (1 - trip.route)));
  const kmLeft = Math.max(0.1, 7.8 * (1 - trip.route)).toFixed(1);

  const status: Record<Phase, { title: string; sub: string }> = {
    packing: { title: "Packing your order", sub: "Final lab check and sealing the box" },
    pickup: { title: "Rider is collecting it", sub: `At our store, ${STORE_ADDRESS}` },
    enroute: { title: `Arriving in ${minsLeft} min`, sub: `${kmLeft} km away · on Ikorodu Road → Herbert Macaulay Way` },
    arriving: { title: "Your rider is outside", sub: "Have your delivery code ready" },
    delivered: { title: "Delivered", sub: `Handed to ${o.name.split(" ")[0]} at ${at(24 + TRIP_MIN)}` },
  };
  const phases: Phase[] = ["packing", "pickup", "enroute", "arriving", "delivered"];
  const idx = phases.indexOf(trip.phase);
  const steps: { label: string; time: string; i: number }[] = [
    { label: "Order placed", time: at(0), i: -1 },
    { label: "Packed and checked", time: idx > 0 ? at(18) : "In progress", i: 0 },
    { label: "Picked up by rider", time: idx > 1 ? at(24) : "Waiting", i: 1 },
    { label: "On the way", time: idx >= 4 ? at(24 + TRIP_MIN - 2) : idx === 3 ? "Outside" : idx === 2 ? `${minsLeft} min left` : "—", i: 2 },
    { label: "Delivered", time: idx >= 4 ? at(24 + TRIP_MIN) : `ETA ${at(24 + TRIP_MIN)}`, i: 4 },
  ];

  if (pickup) {
    return (
      <>
        <SiteHeader />
        <MobileBar title="Pickup status" />
        <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-4 pb-16 md:flex-row md:gap-6 md:px-8 md:pt-6">
          <DeliveryMap progress={0} showRider={false} homeLabel="volt. store" className="h-[50vh] rounded-3xl md:h-[calc(100vh-140px)] md:flex-1" />
          <div className="card flex flex-col gap-3 p-6 md:w-[420px]">
            <p className="label">Order {o.id}</p>
            <h1 className="font-display text-2xl font-bold">Ready for pickup in about 2 hours</h1>
            <p className="font-medium text-muted">{STORE_ADDRESS}, Lagos · open 9am–7pm. Bring your order number and a photo ID.</p>
          </div>
        </main>
      </>
    );
  }

  const panel = (
    <div className="flex flex-col gap-4">
      {/* status */}
      <section className="card flex flex-col gap-4 px-5 py-5 md:px-6 md:py-6">
        <div className="flex items-center justify-between">
          <span className="label">Order {o.id === "demo" ? "VLT-48213" : o.id}</span>
          <span className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${trip.phase === "delivered" ? "bg-ground text-ink" : "bg-action/25 text-accent"}`}>
            {trip.phase !== "delivered" && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />}
            {trip.phase === "delivered" ? "Complete" : "Live"}
          </span>
        </div>
        <div className="flex flex-col gap-1">
          <h1 key={trip.phase} className="animate-fade-in font-display text-[26px] font-bold leading-tight tracking-[-0.03em] md:text-[32px]">
            {status[trip.phase].title}
          </h1>
          <p className="text-sm font-medium text-muted">{status[trip.phase].sub}</p>
        </div>
        {/* progress */}
        <div className="flex items-center gap-1.5" aria-hidden>
          {[0, 1, 2, 3].map((s) => {
            const fill = s < idx ? 1 : s === idx ? (s === 2 ? (trip.route / 0.96) : 0.5) : 0;
            return (
              <span key={s} className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/10">
                <span className="block h-full rounded-full bg-accent-line transition-[width] duration-500" style={{ width: `${Math.min(1, fill) * 100}%` }} />
              </span>
            );
          })}
        </div>
        {(trip.phase === "enroute" || trip.phase === "arriving") && (
          <div className="flex items-center justify-between rounded-2xl bg-ink px-4 py-3 text-white">
            <span className="flex flex-col">
              <span className="text-xs font-medium text-white/60">Delivery code · give it to the rider</span>
              <span className="font-mono text-2xl tracking-[0.3em] text-action">4821</span>
            </span>
            <Icon name="lock" size={20} className="text-white/60" />
          </div>
        )}
        {trip.phase === "delivered" && (
          <div className="flex flex-col gap-3 rounded-2xl bg-ground p-4">
            <span className="text-sm font-bold">How was your delivery?</span>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} aria-label={`${n} stars`} className="grid h-11 w-11 place-items-center rounded-full bg-white text-faint transition hover:text-[#F5A524]">
                  <Icon name="star" size={20} />
                </button>
              ))}
            </div>
            <button onClick={trip.replay} className="flex w-fit items-center gap-1.5 text-[13px] font-bold text-accent">
              <Icon name="refresh" size={14} /> Replay the trip
            </button>
          </div>
        )}
      </section>

      {/* rider */}
      <section className={`card flex items-center gap-3.5 px-5 py-4 transition-opacity ${idx < 1 ? "opacity-60" : ""}`}>
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-ink font-display text-base font-bold text-action">TA</span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex items-center gap-1.5 text-[15px] font-bold">
            Tunde A.
            <span className="flex items-center gap-0.5 text-xs font-bold text-muted">
              <Icon name="star" size={12} className="text-[#F5A524]" /> 4.9
            </span>
          </span>
          <span className="truncate text-[13px] font-medium text-muted">{idx < 1 ? "Assigned · heading to the store" : "Bajaj Boxer · LND 482 KJ"}</span>
        </span>
        <a href="tel:+2348000000000" aria-label="Call rider" className="grid h-11 w-11 place-items-center rounded-full bg-action text-on-action">
          <Icon name="call" size={18} />
        </a>
        <a href="sms:+2348000000000" aria-label="Message rider" className="grid h-11 w-11 place-items-center rounded-full border border-black/10 bg-white">
          <Icon name="chat" size={18} />
        </a>
      </section>

      {/* timeline */}
      <section className="card px-5 py-5 md:px-6">
        <h2 className="mb-4 font-display text-lg font-semibold tracking-[-0.02em]">Progress</h2>
        <ol>
          {steps.map((s, k) => {
            const done = s.i < idx || (s.i === 4 && idx === 4);
            const now_ = s.i === idx && idx !== 4;
            return (
              <li key={s.label} className="flex gap-4">
                <span className="flex flex-col items-center">
                  <span className={`grid h-[22px] w-[22px] place-items-center rounded-full ${done ? "bg-ink text-white" : now_ ? "bg-action" : "border-[1.5px] border-black/20 bg-white"}`}>
                    {done && <Icon name="check" size={12} strokeWidth={2.6} />}
                    {now_ && <span className="h-2 w-2 animate-ping rounded-full bg-accent-line" />}
                  </span>
                  {k < steps.length - 1 && <span className={`min-h-7 w-0.5 flex-1 ${done ? "bg-ink/60" : "bg-black/[0.12]"}`} />}
                </span>
                <span className="flex flex-1 items-start justify-between gap-3 pb-4">
                  <span className={`text-[15px] font-bold ${done || now_ ? "" : "text-muted-2"}`}>{s.label}</span>
                  <span className="num shrink-0 text-[13px] font-medium text-muted">{s.time}</span>
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      {/* delivery details */}
      <section className="card flex flex-col gap-3.5 px-5 py-5 md:px-6">
        <Detail icon="pin" title={`${o.street ?? ""}${o.street ? ", " : ""}${o.area}`} sub={`Delivering to ${o.name} · ${o.phone}`} />
        <div className="flex items-center gap-2">
          {o.items.slice(0, 3).map((i) => (
            <span key={i.id} className="relative h-12 w-12 overflow-hidden rounded-xl bg-plate">
              <Image src={i.image} alt={i.name} fill sizes="48px" className="object-contain p-1" />
            </span>
          ))}
          <span className="ml-1 flex flex-col">
            <span className="text-sm font-bold">
              {o.items.reduce((n, i) => n + i.qty, 0)} items · {naira(o.total)}
            </span>
            <span className="text-xs font-medium text-muted">{o.method === "cod" ? "Pay the rider on delivery" : "Paid"}</span>
          </span>
        </div>
        <Link href="/repairs" className="flex items-center gap-2 text-[13px] font-bold text-accent">
          <Icon name="wrench" size={14} /> Problem with the order? Talk to us
        </Link>
      </section>
    </div>
  );

  return (
    <>
      <SiteHeader />
      <MobileBar title="Track order" />
      {/* desktop */}
      <main className="mx-auto hidden w-full max-w-[1440px] gap-6 px-8 pb-10 pt-6 md:flex">
        <div className="w-[420px] shrink-0">{panel}</div>
        <div className="sticky top-[100px] h-[calc(100vh-130px)] min-h-[560px] flex-1">
          <DeliveryMap progress={trip.route} showRider={idx >= 1} homeLabel={`You · ${o.area}`} initialZoom={1} className="h-full rounded-[28px] border border-black/[0.06]" />
        </div>
      </main>
      {/* phone */}
      <main className="flex flex-col md:hidden">
        <DeliveryMap progress={trip.route} showRider={idx >= 1} homeLabel={`You · ${o.area}`} initialZoom={1.5} follow className="h-[48vh] min-h-[320px]" />
        <div className="relative z-10 -mt-6 rounded-t-[28px] bg-ground px-4 pb-12 pt-3">
          <span className="mx-auto mb-3 block h-[5px] w-10 rounded-full bg-black/15" />
          {panel}
        </div>
      </main>
    </>
  );
}

function Detail({ icon, title, sub }: { icon: IconName; title: string; sub: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ground">
        <Icon name={icon} size={18} />
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="text-[15px] font-bold">{title}</span>
        <span className="text-[13px] font-medium text-muted">{sub}</span>
      </span>
    </div>
  );
}
