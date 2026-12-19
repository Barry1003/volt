"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Footer, HelpLink, MobileTabBar, SiteHeader } from "@/components/chrome";
import { Icon } from "@/components/icons";
import { useCart } from "@/lib/cart";
import { careFor, naira } from "@/lib/data";
import { clock } from "@/lib/dates";
import { capitalise, LAGOS, relDay, standardDeliveryDay } from "@/lib/delivery";
import { useStoreInfo } from "@/lib/store-info";
import { useNow } from "@/lib/persisted";
import { useAccountOrder } from "@/lib/sync";

export default function OrderPage() {
  const { id } = useParams<{ id: string }>();
  const { getOrder, ready } = useCart();
  const [copied, setCopied] = useState(false);
  const now = useNow();
  const local = ready ? getOrder(id) : null;
  const remote = useAccountOrder(id, !ready || !!local);
  const times = useStoreInfo().delivery;

  if (!ready || !now || (!local && remote === undefined)) return <main className="min-h-screen" />;
  const o = local ?? remote;
  if (!o) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="font-display text-2xl font-bold">We couldn’t find order {id}</h1>
        <p className="font-medium text-muted">Check the order number in your receipt email, or call us on 0700 VOLT NG.</p>
        <Link href="/shop" className="btn btn-primary mt-2 px-6 py-3.5 text-sm">
          Back to the shop
        </Link>
      </main>
    );
  }

  const first = o.name.split(" ")[0];
  const pickup = o.speed === "pickup";
  const express = o.speed === "express";
  // Every time is worked out from when the order was placed, not from when this page opened.
  const placed = o.placedAt ? new Date(o.placedAt) : now;
  const at = (hours: number) => new Date(placed.getTime() + hours * 3_600_000);
  const when = (d: Date) => `${capitalise(relDay(d, now))}, ${clock(d)}`;
  const outOfLagos = !pickup && (o.state ?? LAGOS) !== LAGOS;
  const delivery = standardDeliveryDay(placed, times);
  const arrive = pickup
    ? `Ready for pickup ${relDay(at(2), now) === "today" ? `today at about ${clock(at(2))}` : `from ${when(at(2))}`}`
    : express
      ? `Arriving ${relDay(at(4), now)} by ${clock(at(4))}`
      : outOfLagos
        ? "Arriving in 2 to 4 days"
        : `Arriving ${relDay(delivery, now)} by 6pm`;
  const steps = pickup
    ? [
        ["Order placed", when(placed), "done"],
        ["Lab check and packing", `By ${clock(at(1))}`, now < at(1) ? "now" : "done"],
        ["Ready at the store", `From ${clock(at(2))}`, now < at(1) ? "next" : now < at(2) ? "now" : "done"],
        ["Picked up", "Bring your order number", "next"],
      ]
    : [
        ["Order placed", when(placed), "done"],
        ["Lab check and packing", express ? `By ${clock(at(1))}` : `By ${clock(at(3))}`, now < at(express ? 1 : 3) ? "now" : "done"],
        ["Out for delivery", express ? `By ${clock(at(1))}` : outOfLagos ? "With the courier" : `${capitalise(relDay(delivery, now))}, morning`, now < at(express ? 1 : 3) ? "next" : "now"],
        ["Delivered", express ? `By ${clock(at(4))}` : outOfLagos ? "In 2 to 4 days" : `${capitalise(relDay(delivery, now))}, by 6pm`, "next"],
      ];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(o.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked: ignore */
    }
  };

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col items-center gap-5 px-4 pb-16 pt-10 md:gap-6 md:pb-28 md:pt-16">
        {/* the charged state: lime disc, check drawn once */}
        <span className="grid h-14 w-14 place-items-center rounded-full bg-action md:h-[72px] md:w-[72px]">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="draw-check" aria-hidden>
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
        <h1 className="font-display text-[30px] font-bold tracking-[-0.03em] md:text-5xl">Order confirmed</h1>
        <p className="max-w-[600px] text-center text-[15px] font-medium leading-[23px] text-ink-2 md:text-[17px] md:leading-[27px]">
          Thanks, {first}. A receipt is on its way to {o.email}. We’ll text {o.phone} when your order {pickup ? "is ready" : "leaves our store"}.
        </p>
        <button onClick={copy} className="flex min-h-11 items-center gap-2.5 rounded-[10px] border border-line bg-surface py-2.5 pl-4 pr-3 transition hover:border-ink/25" aria-label="Copy order number">
          <span className="text-[13px] font-semibold text-muted-2">Order</span>
          <span className="font-mono text-[15px] tracking-[0.04em]">{o.id}</span>
          <span className="text-xs font-bold text-ink-2">{copied ? "Copied" : <Icon name="copy" size={16} className="text-muted" />}</span>
        </button>

        <section className="card print-up w-full px-5 py-5 [animation-delay:120ms] md:px-8 md:py-7">
          <div className="mb-4 flex flex-col gap-1 md:mb-5 md:flex-row md:items-center md:justify-between">
            <h2 className="font-display text-lg font-semibold tracking-[-0.02em] md:text-[22px]">{arrive}</h2>
            <span className="text-sm font-medium text-muted">
              {pickup ? "Pickup" : express ? "Express delivery" : "Standard delivery"} · {o.area}
            </span>
          </div>
          <ol>
            {steps.map(([a, b, st], k) => (
              <li key={a} className="flex gap-4">
                <span className="flex flex-col items-center">
                  <span
                    className={`grid h-[22px] w-[22px] place-items-center rounded-full ${st === "done" ? "bg-ink text-white" : st === "now" ? "ring-now bg-action" : "border-[1.5px] border-ink/20 bg-surface"}`}
                  >
                    {st === "done" && <Icon name="check" size={12} strokeWidth={2.6} />}
                    {st === "now" && <span className="h-2 w-2 rounded-full bg-ink" />}
                  </span>
                  {k < steps.length - 1 && <span className={`w-0.5 flex-1 ${st === "done" ? "bg-ink/60" : "bg-ink/[0.12]"}`} style={{ minHeight: 32 }} />}
                </span>
                <span className="flex flex-col gap-0.5 pb-4">
                  <span className={`text-[15px] font-bold ${st === "next" ? "text-muted-2" : ""}`}>{a}</span>
                  <span className="text-[13px] font-medium text-muted">{b}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="card print-up flex w-full flex-col gap-3.5 px-5 py-5 [animation-delay:200ms] md:px-8 md:py-6">
          {o.items.map((i) => (
            <div key={i.id} className="flex items-center gap-3.5">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[10px] bg-plate">
                <Image src={i.image} alt="" fill sizes="64px" className="object-contain p-1.5" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[15px] font-bold">
                  {i.qty > 1 ? `${i.qty} × ` : ""}
                  {i.name}
                </span>
                <span className="truncate text-[13px] font-medium text-muted">
                  {i.grade} · {i.variant}
                  {i.care ? " · Volt Care included" : ""}
                </span>
              </div>
              <span className="num text-[15px] font-bold">{naira((i.price + (i.care ? careFor(i.kind) : 0)) * i.qty)}</span>
            </div>
          ))}
          <div className="flex items-center justify-between border-t border-line pt-3.5">
            <span className="text-[15px] font-medium text-muted">
              {o.method === "card" ? "Card" : o.method === "transfer" ? "Bank transfer" : "Pay on delivery"}
              {o.delivery ? ` · delivery ${naira(o.delivery)}` : ""}
              {o.discount ? ` · ${o.promoCode} −${naira(o.discount)}` : ""}
            </span>
            <span className="num font-display text-[22px] font-bold">{naira(o.total)}</span>
          </div>
        </section>

        <div className="flex w-full flex-col gap-3 md:flex-row">
          <Link href={`/order/${o.id}/track`} className="btn btn-primary flex-1 py-4 text-base">
            {pickup ? "See pickup status" : "Track this order"}
          </Link>
          <Link href="/shop" className="btn btn-outline flex-1 py-4 text-base">
            Continue shopping
          </Link>
        </div>
        <Link href="/repairs" className="card flex w-full items-center gap-3 px-4 py-3.5 text-sm font-medium text-ink-2 transition hover:border-ink/20">
          <Icon name="wrench" size={18} />
          Your old phone acting up? Bring it along {pickup ? "when you pick up" : "to our store"} and we’ll check it for free.
        </Link>
        <HelpLink orderId={o.id} />
      </main>
      <Footer />
      <MobileTabBar />
    </>
  );
}
