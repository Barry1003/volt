"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Footer, MobileActionBar, MobileBar, SiteHeader } from "@/components/chrome";
import { Icon } from "@/components/icons";
import { CartItem, useCart } from "@/lib/cart";
import { careFor, DELIVERY_FEE, FREE_DELIVERY_FROM, naira } from "@/lib/data";

export default function CartPage() {
  const { items, count, itemsTotal, careTotal, subtotal, ready, setQty, remove, toggleCare } = useCart();
  const [code, setCode] = useState("");
  const [codeMsg, setCodeMsg] = useState<string | null>(null);
  const delivery = subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
  const total = subtotal + delivery;
  const laptopWithoutCare = items.find((i) => i.kind === "laptop" && !i.care);

  return (
    <>
      <SiteHeader />
      <MobileBar title="Your cart" right={<span className="num text-sm font-medium text-muted-2">{count} items</span>} />
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 px-4 pb-40 pt-2 md:gap-7 md:px-8 md:pb-24 md:pt-8">
        <div className="hidden items-end justify-between md:flex">
          <h1 className="flex items-baseline gap-3.5 font-display text-[40px] font-bold tracking-[-0.03em]">
            Your cart <span className="num font-sans text-base font-medium tracking-normal text-muted-2">{count} items</span>
          </h1>
          <Link href="/" className="flex items-center gap-1.5 text-sm font-bold text-accent">
            <Icon name="left" size={16} strokeWidth={2} /> Continue shopping
          </Link>
        </div>

        {!ready ? (
          <div className="skeleton h-64 rounded-3xl" />
        ) : items.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 px-6 py-20 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-ground">
              <Icon name="cart" size={24} />
            </span>
            <h2 className="font-display text-xl font-semibold">Your cart is empty</h2>
            <p className="text-[15px] font-medium text-muted">Phones and laptops you add will show here.</p>
            <Link href="/" className="btn btn-primary mt-2 px-6 py-3.5 text-sm">
              Browse gadgets
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-8">
            <div className="flex min-w-0 flex-1 flex-col gap-3.5 md:gap-4">
              <DeliveryProgress subtotal={subtotal} />
              {items.map((i) => (
                <Line key={i.id} item={i} setQty={setQty} remove={remove} toggleCare={toggleCare} />
              ))}
              {laptopWithoutCare && (
                <div className="card flex items-center gap-4 px-4 py-4 md:px-5">
                  <span className="hidden h-11 w-11 place-items-center rounded-[14px] bg-ground md:grid">
                    <Icon name="shield" size={22} />
                  </span>
                  <div className="flex flex-1 flex-col gap-0.5">
                    <span className="text-[15px] font-bold">Cover the {laptopWithoutCare.name.split(" ")[0]} too</span>
                    <span className="text-[13px] font-medium text-muted">Volt Care for laptops: 12 months, screen, keyboard and battery.</span>
                  </div>
                  <button onClick={() => toggleCare(laptopWithoutCare.id, true)} className="btn btn-outline shrink-0 px-4 py-3 text-sm">
                    Add for {naira(careFor("laptop"))}
                  </button>
                </div>
              )}
            </div>

            <aside className="card flex w-full flex-col gap-4 px-4 py-5 md:gap-[18px] md:px-7 md:py-7 lg:sticky lg:top-[100px] lg:w-[440px]">
              <h2 className="hidden font-display text-[22px] font-semibold tracking-[-0.02em] md:block">Order summary</h2>
              <dl className="flex flex-col gap-3 text-[15px]">
                <SumRow k={`Items (${count})`} v={naira(itemsTotal)} />
                {careTotal > 0 && <SumRow k="Volt Care" v={naira(careTotal)} />}
                <SumRow k="Delivery" v={delivery ? naira(delivery) : "Free"} accent={!delivery} />
              </dl>
              <form
                className="flex flex-col gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  setCodeMsg(code.trim() ? `“${code.trim()}” isn’t a valid code. Check the spelling and try again.` : "Enter a code first.");
                }}
              >
                <label htmlFor="promo" className="text-[13px] font-bold">
                  Promo code
                </label>
                <div className="flex gap-2">
                  <input id="promo" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Enter code" className="input" aria-invalid={!!codeMsg} />
                  <button className="btn btn-outline rounded-[14px] px-5 text-[15px]">Apply</button>
                </div>
                {codeMsg && <p className="text-[13px] font-medium text-[#c2410c]">{codeMsg}</p>}
              </form>
              <div className="flex items-center justify-between border-t border-black/[0.08] pt-4">
                <span className="text-[17px] font-bold">Total</span>
                <span className="num font-display text-[22px] font-bold md:text-[28px]">{naira(total)}</span>
              </div>
              <Link href="/checkout" className="btn btn-primary hidden py-[18px] text-base md:flex">
                <span className="num">Check out · {naira(total)}</span>
              </Link>
              <div className="hidden flex-wrap justify-center gap-2 md:flex">
                {["Card", "Bank transfer", "Pay on delivery"].map((m) => (
                  <span key={m} className="rounded-full bg-ground px-2.5 py-1 text-xs font-bold text-ink-2">
                    {m}
                  </span>
                ))}
              </div>
              <p className="hidden items-center justify-center gap-1.5 text-xs font-medium text-muted md:flex">
                <Icon name="lock" size={14} /> Secure checkout. Your card details are never stored.
              </p>
            </aside>
          </div>
        )}
      </main>
      <div className="hidden md:block">
        <Footer />
      </div>
      {ready && items.length > 0 && (
        <MobileActionBar>
          <Link href="/checkout" className="btn btn-primary w-full py-4 text-base">
            <span className="num">Check out · {naira(total)}</span>
          </Link>
          <p className="mt-2 text-center text-xs font-medium text-muted">Card · Bank transfer · Pay on delivery</p>
        </MobileActionBar>
      )}
    </>
  );
}

function SumRow({ k, v, accent }: { k: string; v: string; accent?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className="font-medium text-muted">{k}</dt>
      <dd className={`num font-bold ${accent ? "text-accent" : ""}`}>{v}</dd>
    </div>
  );
}

function DeliveryProgress({ subtotal }: { subtotal: number }) {
  const free = subtotal >= FREE_DELIVERY_FROM;
  return (
    <div className="flex items-center gap-3.5 rounded-[18px] border border-accent-line/40 bg-action/20 px-4 py-3.5 md:px-5 md:py-4">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-action">
        <Icon name="truck" size={18} />
      </span>
      <div className="flex flex-1 flex-col gap-1">
        <span className="text-[15px] font-bold">{free ? "Free delivery unlocked" : `${naira(FREE_DELIVERY_FROM - subtotal)} away from free delivery`}</span>
        {free ? (
          <span className="text-[13px] font-medium text-ink-2">Orders over ₦500,000 ship free. Arrives tomorrow if you order by 6pm.</span>
        ) : (
          <span className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/10">
            <span className="block h-full rounded-full bg-accent-line transition-all duration-500" style={{ width: `${(subtotal / FREE_DELIVERY_FROM) * 100}%` }} />
          </span>
        )}
      </div>
    </div>
  );
}

function Line({
  item: i,
  setQty,
  remove,
  toggleCare,
}: {
  item: CartItem;
  setQty: (id: string, n: number) => void;
  remove: (id: string) => void;
  toggleCare: (id: string, on: boolean) => void;
}) {
  return (
    <div className="animate-fade-up overflow-hidden rounded-[20px] border border-black/[0.06] bg-white md:rounded-3xl">
      <div className="flex gap-3.5 p-3 md:gap-5 md:p-5 md:pr-6">
        <Link href={`/product/${i.slug}`} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-[14px] bg-plate md:h-[130px] md:w-[150px] md:rounded-2xl">
          <Image src={i.image} alt={i.name} fill sizes="150px" className="object-contain p-2.5" />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col gap-1 md:gap-1.5">
          <span className="label hidden md:block">{i.brand}</span>
          <Link href={`/product/${i.slug}`} className="font-display text-base font-semibold tracking-[-0.02em] md:text-xl">
            {i.name}
          </Link>
          <span className="text-xs font-medium text-muted md:text-sm">
            {i.variant}
            <span className="md:hidden"> · {i.grade}</span>
          </span>
          <div className="hidden gap-2 md:flex">
            <span className="rounded-full bg-ground px-2.5 py-1 text-xs font-bold">{i.grade}</span>
            <span className="rounded-full bg-ground px-2.5 py-1 text-xs font-bold">{i.grade === "Brand new" ? "1-year" : "6-month"} warranty</span>
          </div>
          <span className="num font-display text-base font-bold md:hidden">{naira(i.price)}</span>
          <div className="mt-auto flex items-center justify-between gap-3 pt-1 md:justify-start md:gap-5">
            <div className="md:hidden">
              <Stepper item={i} setQty={setQty} />
            </div>
            <button className="hidden text-[13px] font-bold md:block">Save for later</button>
            <button onClick={() => remove(i.id)} className="text-[13px] font-bold text-muted" aria-label={`Remove ${i.name}`}>
              <span className="hidden md:inline">Remove</span>
              <Icon name="trash" size={18} className="md:hidden" />
            </button>
          </div>
        </div>
        <div className="hidden flex-col items-end gap-3.5 md:flex">
          <span className="num font-display text-xl font-bold">{naira(i.price * i.qty)}</span>
          <Stepper item={i} setQty={setQty} />
        </div>
      </div>
      {i.care && (
        <div className="flex items-center gap-3 border-t border-black/[0.08] bg-soft px-3.5 py-3 md:px-5 md:py-3.5">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-ink text-action">
            <Icon name="shield" size={13} />
          </span>
          <span className="flex flex-1 flex-col">
            <span className="text-[13px] font-bold md:text-sm">Volt Care · 12 months</span>
            <span className="hidden text-[13px] font-medium text-muted md:block">
              {i.kind === "phone" ? "Screen and battery" : "Screen, keyboard and battery"} cover for this {i.kind}
            </span>
          </span>
          <span className="num text-[13px] font-bold md:text-[15px]">{naira(careFor(i.kind) * i.qty)}</span>
          <button onClick={() => toggleCare(i.id, false)} className="text-[13px] font-bold text-muted">
            Remove
          </button>
        </div>
      )}
    </div>
  );
}

function Stepper({ item, setQty }: { item: CartItem; setQty: (id: string, n: number) => void }) {
  return (
    <div className="flex items-center rounded-full border border-black/[0.12] bg-white">
      <button aria-label="Decrease quantity" disabled={item.qty <= 1} onClick={() => setQty(item.id, item.qty - 1)} className="grid h-11 w-11 place-items-center disabled:text-faint">
        <Icon name="minus" size={15} strokeWidth={2} />
      </button>
      <span className="num w-6 text-center font-display font-semibold">{item.qty}</span>
      <button aria-label="Increase quantity" disabled={item.qty >= 9} onClick={() => setQty(item.id, item.qty + 1)} className="grid h-11 w-11 place-items-center disabled:text-faint">
        <Icon name="plus" size={15} strokeWidth={2} />
      </button>
    </div>
  );
}
