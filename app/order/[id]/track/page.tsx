"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { HelpLink, MobileBar, SiteHeader } from "@/components/chrome";
import { DeliveryMap } from "@/components/DeliveryMap";
import { Icon, IconName } from "@/components/icons";
import { Order, useCart } from "@/lib/cart";
import { getProduct, naira, STORE_ADDRESS } from "@/lib/data";
import { clock, shortDate } from "@/lib/dates";
import { capitalise, LAGOS, relDay, standardDeliveryDay } from "@/lib/delivery";
import { hoursLabel } from "@/lib/shop-settings";
import { useStoreInfo } from "@/lib/store-info";
import { useNow } from "@/lib/persisted";
import { useAccountOrder } from "@/lib/sync";

/**
 * Live order tracking.
 * Real orders poll /api/orders/[id]/tracking for delivery status and rider location.
 * The demo order uses a simulated trip for demonstration.
 */
const TRIP_MS = 90_000;
const TRIP_MIN = 26;

type Phase = "packing" | "pickup" | "enroute" | "arriving" | "delivered";

type TrackingData = {
  orderStatus: string;
  delivery: {
    status: string;
    riderName: string;
    riderPhone: string;
    code: string;
    assignedAt: string;
    pickedUpAt: string | null;
    deliveredAt: string | null;
    location: { lat: number; lng: number; at: string } | null;
  } | null;
} | null;

function useTracking(orderId: string, enabled: boolean): TrackingData {
  const [data, setData] = useState<TrackingData>(null);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const poll = async () => {
      try {
        const res = await fetch(`/api/orders/${orderId}/tracking`);
        if (res.ok && active) setData(await res.json());
      } catch { /* retry next interval */ }
    };
    poll();
    const id = setInterval(poll, 12_000);
    return () => { active = false; clearInterval(id); };
  }, [orderId, enabled]);
  return data;
}

function deliveryStatusToPhase(s: string | undefined): Phase {
  switch (s) {
    case "assigned": return "pickup";
    case "picked_up": return "enroute";
    case "in_transit": return "enroute";
    case "arriving": return "arriving";
    case "delivered": return "delivered";
    default: return "packing";
  }
}

/** `anchor` is when the rider leaves (ms); the trip carries on from there across reloads. */
function useTrip(run: boolean, anchor: number | null) {
  const [t, setT] = useState(0);
  const [openedAt] = useState(() => Date.now());
  const [replayFrom, setReplayFrom] = useState<number | null>(null);
  const startedAt = replayFrom ?? anchor ?? openedAt;
  useEffect(() => {
    if (!run) return;
    const tick = () => setT(Math.max(0, Math.min(1, (Date.now() - startedAt) / TRIP_MS)));
    const id = setInterval(tick, 250);
    tick();
    return () => clearInterval(id);
  }, [run, startedAt]);
  const phase: Phase = t < 0.06 ? "packing" : t < 0.14 ? "pickup" : t < 0.9 ? "enroute" : t < 1 ? "arriving" : "delivered";
  const route = t < 0.14 ? 0 : t < 0.9 ? ease((t - 0.14) / 0.76) * 0.96 : t < 1 ? 0.96 + ((t - 0.9) / 0.1) * 0.04 : 1;
  return { t, phase, route, replay: () => (setReplayFrom(Date.now()), setT(0)) };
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
  const { getOrder, ready } = useCart();
  const local = id === "demo" ? demoOrder : ready ? getOrder(id) : null;
  const remote = useAccountOrder(id, !ready || !!local);
  const o = local ?? remote ?? null;
  const pickup = o?.speed === "pickup";
  const now = useNow();
  const [rating, setRating] = useState(0);
  const placedMs = o?.placedAt ? new Date(o.placedAt).getTime() : null;
  const isDemo = id === "demo";
  const info = useStoreInfo();
  const storeAddress = info.contact.address ?? `${STORE_ADDRESS}, Lagos`;
  const tracking = useTracking(id, !!o && !isDemo);
  // Standard orders leave the store on the delivery morning; express leaves as soon as it is placed.
  const dispatchAt = o && !isDemo && placedMs !== null ? (o.speed === "standard" ? standardDeliveryDay(new Date(placedMs), info.delivery).getTime() : placedMs) : null;
  const outOfLagos = !!o && !pickup && (o.state ?? LAGOS) !== LAGOS;
  const hasRealDelivery = !!tracking?.delivery;
  const scheduled = !!o && !isDemo && !hasRealDelivery && (outOfLagos || (dispatchAt !== null && now !== null && now.getTime() < dispatchAt));
  const trip = useTrip(!!o && !pickup && !scheduled && now !== null && !hasRealDelivery, dispatchAt);

  const realPhase = hasRealDelivery ? deliveryStatusToPhase(tracking.delivery?.status) : null;
  const activePhase = realPhase ?? trip.phase;
  const riderName = tracking?.delivery?.riderName ?? "Tunde A.";
  const riderPhone = tracking?.delivery?.riderPhone ?? "+2348000000000";
  const riderInitials = riderName.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const deliveryCode = tracking?.delivery?.code ?? "4821";

  if (!ready || !now || (!local && remote === undefined)) return <main className="min-h-screen" />;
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

  // Times on the trip count from 24 minutes before the rider collects (packing and hand-over).
  const placed = dispatchAt !== null ? new Date(o.speed === "standard" ? dispatchAt - 24 * 60_000 : dispatchAt) : now;
  const at = (min: number) => clock(new Date(placed.getTime() + min * 60_000));
  const minsLeft = Math.max(1, Math.ceil(TRIP_MIN * (1 - trip.route)));
  const kmLeft = Math.max(0.1, 7.8 * (1 - trip.route)).toFixed(1);

  const statusText: Record<Phase, { title: string; sub: string }> = {
    packing: { title: "Packing your order", sub: "Final lab check and sealing the box" },
    pickup: { title: "Rider is collecting it", sub: `At our store, ${storeAddress}` },
    enroute: { title: hasRealDelivery ? `${riderName} is on the way` : `Arriving in ${minsLeft} min`, sub: hasRealDelivery ? "Live tracking active" : `${kmLeft} km away · on Ikorodu Road → Herbert Macaulay Way` },
    arriving: { title: "Your rider is outside", sub: "Have your delivery code ready" },
    delivered: { title: "Delivered", sub: tracking?.delivery?.deliveredAt ? `Handed to ${o.name.split(" ")[0]}` : `Handed to ${o.name.split(" ")[0]} at ${at(24 + TRIP_MIN)}` },
  };
  const phases: Phase[] = ["packing", "pickup", "enroute", "arriving", "delivered"];
  const idx = phases.indexOf(activePhase);
  const steps: { label: string; time: string; i: number }[] = [
    { label: "Order placed", time: placedMs ? `${capitalise(relDay(new Date(placedMs), now))}, ${clock(new Date(placedMs))}` : at(0), i: -1 },
    { label: "Packed and checked", time: idx > 0 ? at(18) : "In progress", i: 0 },
    { label: "Picked up by rider", time: idx > 1 ? at(24) : "Waiting", i: 1 },
    { label: "On the way", time: idx >= 4 ? at(24 + TRIP_MIN - 2) : idx === 3 ? "Outside" : idx === 2 ? `${minsLeft} min left` : "—", i: 2 },
    { label: "Delivered", time: idx >= 4 ? at(24 + TRIP_MIN) : `ETA ${at(24 + TRIP_MIN)}`, i: 4 },
  ];

  if (scheduled) {
    const day = dispatchAt ? new Date(dispatchAt) : now;
    return (
      <>
        <SiteHeader />
        <MobileBar title="Track order" />
        <main className="mx-auto flex w-full max-w-[640px] flex-col gap-4 px-4 pb-16 pt-4 md:pt-12">
          <section className="card flex flex-col gap-3 p-6">
            <p className="label">Order {o.id}</p>
            <h1 className="font-display text-2xl font-bold tracking-[-0.02em] md:text-[32px]">
              {outOfLagos ? "On its way by courier, 2 to 4 days" : `Out for delivery ${relDay(day, now)} morning`}
            </h1>
            <p className="font-medium text-muted">
              {outOfLagos
                ? `We’ll text ${o.phone} with the courier’s tracking number once it leaves our store.`
                : `Your rider leaves our store at about ${clock(day)} on ${shortDate(day)}. Live tracking starts then, and we’ll text ${o.phone}.`}
            </p>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row">
              <Link href={`/order/${o.id}`} className="btn btn-primary px-6 py-3.5 text-sm">
                See order details
              </Link>
              <Link href="/order/demo/track" className="btn btn-outline px-6 py-3.5 text-sm">
                See how live tracking works
              </Link>
            </div>
          </section>
          <p className="text-center text-[13px] font-medium text-muted">{capitalise(relDay(new Date(placedMs ?? now.getTime()), now))}: order placed and sent to our lab for checks.</p>
        </main>
      </>
    );
  }

  if (pickup) {
    return (
      <>
        <SiteHeader />
        <MobileBar title="Pickup status" />
        <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-4 pb-16 md:flex-row md:gap-6 md:px-8 md:pt-6">
          <DeliveryMap progress={0} showRider={false} homeLabel="volt. store" className="h-[50vh] rounded-[24px] md:h-[calc(100vh-140px)] md:flex-1" />
          <div className="card flex flex-col gap-3 p-6 md:w-[420px]">
            <p className="label">Order {o.id}</p>
            <h1 className="font-display text-2xl font-bold">Ready for pickup in about 2 hours</h1>
            <p className="font-medium text-muted">{storeAddress} · {hoursLabel(info.hours)}. Bring your order number and a photo ID.</p>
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
          <span className="tag flex items-center gap-1.5 border border-line">
            {activePhase !== "delivered" && <span className="ring-now h-1.5 w-1.5 rounded-full bg-success" />}
            {activePhase === "delivered" ? "Complete" : "Live"}
          </span>
        </div>
        <div className="flex flex-col gap-1">
          <h1 key={activePhase} className="animate-fade-in font-display text-[26px] font-bold leading-tight tracking-[-0.03em] md:text-[32px]">
            {statusText[activePhase].title}
          </h1>
          <p className="text-sm font-medium text-muted">{statusText[activePhase].sub}</p>
        </div>
        {/* progress */}
        <div className="flex items-center gap-1.5" aria-hidden>
          {[0, 1, 2, 3].map((s) => {
            const fill = s < idx ? 1 : s === idx ? (s === 2 ? (trip.route / 0.96) : 0.5) : 0;
            return (
              <span key={s} className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10">
                <span className="block h-full origin-left bg-ink transition-transform duration-[420ms] ease-[cubic-bezier(.2,.8,.2,1)]" style={{ transform: `scaleX(${Math.min(1, fill)})` }} />
              </span>
            );
          })}
        </div>
        {(activePhase === "enroute" || activePhase === "arriving") && (
          <div className="flex items-center justify-between rounded-[16px] bg-ink px-4 py-3 text-white">
            <span className="flex flex-col">
              <span className="text-xs font-medium text-white/60">Delivery code · give it to the rider</span>
              <span className="font-mono text-2xl tracking-[0.3em] text-action">{deliveryCode}</span>
            </span>
            <Icon name="lock" size={20} className="text-white/60" />
          </div>
        )}
        {activePhase === "delivered" && (
          <div className="flex flex-col gap-3 rounded-[16px] border border-line p-4">
            <span className="text-sm font-bold">How was your delivery?</span>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
                  aria-pressed={rating === n}
                  onClick={() => setRating(n)}
                  className={`grid h-11 w-11 place-items-center rounded-[10px] bg-surface transition hover:text-[#F5A524] ${n <= rating ? "text-[#F5A524]" : "text-faint"}`}
                >
                  <Icon name="star" size={20} />
                </button>
              ))}
            </div>
            {rating > 0 && <p className="text-[13px] font-medium text-muted">Thanks, your rating helps our riders.</p>}
            <button onClick={trip.replay} className="flex min-h-11 w-fit items-center gap-1.5 text-[13px] font-bold text-ink-2">
              <Icon name="refresh" size={14} /> Replay the trip
            </button>
          </div>
        )}
      </section>

      {/* rider */}
      <section className={`card flex items-center gap-3.5 px-5 py-4 transition-opacity ${idx < 1 ? "opacity-60" : ""}`}>
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-ink font-display text-base font-bold text-white">{riderInitials}</span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex items-center gap-1.5 text-[15px] font-bold">
            {riderName}
          </span>
          <span className="truncate text-[13px] font-medium text-muted">{idx < 1 ? "Assigned · heading to the store" : "Your rider"}</span>
        </span>
        <a href={`tel:${riderPhone}`} aria-label="Call rider" className="grid h-11 w-11 place-items-center rounded-[10px] bg-action text-on-action">
          <Icon name="call" size={18} />
        </a>
        <a href={`sms:${riderPhone}`} aria-label="Message rider" className="grid h-11 w-11 place-items-center rounded-[10px] border border-line bg-surface">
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
                  <span className={`grid h-[22px] w-[22px] place-items-center rounded-full ${done ? "bg-ink text-white" : now_ ? "ring-now bg-action" : "border-[1.5px] border-ink/20 bg-surface"}`}>
                    {done && <Icon name="check" size={12} strokeWidth={2.6} />}
                    {now_ && <span className="h-2 w-2 rounded-full bg-ink" />}
                  </span>
                  {k < steps.length - 1 && <span className={`min-h-7 w-0.5 flex-1 ${done ? "bg-ink/60" : "bg-ink/[0.12]"}`} />}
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
            <span key={i.id} className="relative h-12 w-12 overflow-hidden rounded-[10px] bg-plate">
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
        <HelpLink orderId={o.id} inCard />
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
          <DeliveryMap progress={trip.route} showRider={idx >= 1} homeLabel={`You · ${o.area}`} initialZoom={1} className="h-full rounded-[24px] border border-line" />
        </div>
      </main>
      {/* phone */}
      <main className="flex flex-col md:hidden">
        <DeliveryMap progress={trip.route} showRider={idx >= 1} homeLabel={`You · ${o.area}`} initialZoom={1.5} follow className="h-[48vh] min-h-[320px]" />
        <div className="relative z-10 -mt-6 rounded-t-[28px] bg-ground px-4 pb-12 pt-3">
          <span className="mx-auto mb-3 block h-[5px] w-10 rounded-full bg-ink/15" />
          {panel}
        </div>
      </main>
    </>
  );
}

function Detail({ icon, title, sub }: { icon: IconName; title: string; sub: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] border border-line">
        <Icon name={icon} size={18} />
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="text-[15px] font-bold">{title}</span>
        <span className="text-[13px] font-medium text-muted">{sub}</span>
      </span>
    </div>
  );
}
