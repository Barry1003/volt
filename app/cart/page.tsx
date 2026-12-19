"use client";

import Image from "next/image";
import Link from "next/link";
import { Footer, MobileActionBar, MobileBar, MobileTabBar, SiteHeader } from "@/components/chrome";
import { ChargeBar } from "@/components/ChargeBar";
import { Icon } from "@/components/icons";
import { RollingNumber } from "@/components/RollingNumber";
import { CartItem, useCart } from "@/lib/cart";
import { deliveryFee, plural } from "@/lib/cart-math";
import { discountFor } from "@/lib/promo";
import { useStoreInfo } from "@/lib/store-info";
import { warrantyFor } from "@/lib/shop-settings";
import { PromoBox } from "@/components/PromoBox";
import { careFor, naira } from "@/lib/data";
import { useWishlist } from "@/lib/wishlist";

export default function CartPage() {
  const { items, count, itemsTotal, careTotal, subtotal, ready, setQty, remove, toggleCare, promo } = useCart();
  const { toggle: save } = useWishlist();
  const saveForLater = (id: string, slug: string) => {
    save(slug, true);
    remove(id);
  };
  const fees = useStoreInfo().fees;
  const delivery = deliveryFee(subtotal, "standard", fees);
  const discount = promo ? discountFor(promo, { itemsTotal, subtotal, delivery }) : 0;
  const total = subtotal + delivery - discount;
  const laptopWithoutCare = items.find((i) => i.kind === "laptop" && !i.care);

  return (
    <>
      <SiteHeader />
      <MobileBar title="Your cart" right={<span className="num text-sm font-medium text-muted-2">{plural(count, "item")}</span>} />
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 px-4 pb-56 pt-2 md:gap-7 md:px-8 md:pb-24 md:pt-8">
        <div className="hidden items-end justify-between md:flex">
          <h1 className="flex items-baseline gap-3.5 font-display text-[40px] font-bold tracking-[-0.03em]">
            Your cart <span className="num font-sans text-base font-medium tracking-normal text-muted-2">{plural(count, "item")}</span>
          </h1>
          <Link href="/shop" className="flex items-center gap-1.5 text-sm font-bold text-accent">
            <Icon name="left" size={16} strokeWidth={2} /> Continue shopping
          </Link>
        </div>

        {!ready ? (
          <div className="skeleton h-64 rounded-[16px]" />
        ) : items.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 px-6 py-20 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-[16px] border border-line">
              <Icon name="cart" size={24} />
            </span>
            <h2 className="font-display text-xl font-semibold">Your cart is empty</h2>
            <p className="text-[15px] font-medium text-muted">Phones and laptops you add will show here.</p>
            <Link href="/shop" className="btn btn-primary mt-2 px-6 py-3.5 text-sm">
              Browse gadgets
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-8">
            <div className="flex min-w-0 flex-1 flex-col gap-3.5 md:gap-4">
              <div className="card px-4 py-4 md:px-5">
                <ChargeBar subtotal={subtotal} />
              </div>
              {items.map((i) => (
                <Line key={i.id} item={i} setQty={setQty} remove={remove} toggleCare={toggleCare} saveForLater={saveForLater} />
              ))}
              {laptopWithoutCare && (
                <div className="card flex items-center gap-4 px-4 py-4 md:px-5">
                  <span className="hidden h-11 w-11 place-items-center rounded-[10px] border border-line md:grid">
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
                {discount > 0 && <SumRow k={`Promo ${promo!.code}`} v={`−${naira(discount)}`} accent />}
              </dl>
              <PromoBox subtotal={subtotal} />
              <div className="flex items-center justify-between border-t border-line pt-4">
                <span className="text-[17px] font-bold">Total</span>
                <RollingNumber value={naira(total)} className="num font-display text-[22px] font-bold md:text-[28px]" />
              </div>
              <Link href="/checkout" className="btn btn-primary hidden py-[18px] text-base md:flex">
                <span className="num">Check out · {naira(total)}</span>
              </Link>
              <div className="hidden flex-wrap justify-center gap-2 md:flex">
                {["Card", "Bank transfer", "Pay on delivery"].map((m) => (
                  <span key={m} className="tag border border-line text-ink-2">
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
        <MobileActionBar aboveTabs>
          <Link href="/checkout" className="btn btn-primary w-full py-4 text-base">
            <span className="num">Check out · {naira(total)}</span>
          </Link>
          <p className="mt-2 text-center text-xs font-medium text-muted">Card · Bank transfer · Pay on delivery</p>
        </MobileActionBar>
      )}
      <MobileTabBar />
    </>
  );
}

function SumRow({ k, v, accent }: { k: string; v: string; accent?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className="font-medium text-muted">{k}</dt>
      <dd className={`num font-bold ${accent ? "text-success" : ""}`}>{v}</dd>
    </div>
  );
}

function Line({
  item: i,
  setQty,
  remove,
  toggleCare,
  saveForLater,
}: {
  item: CartItem;
  setQty: (id: string, n: number) => void;
  remove: (id: string) => void;
  toggleCare: (id: string, on: boolean) => void;
  saveForLater: (id: string, slug: string) => void;
}) {
  const { warranty } = useStoreInfo();
  return (
    <div className="overflow-hidden rounded-[16px] border border-line bg-surface">
      <div className="flex gap-3.5 p-3 md:gap-5 md:p-5 md:pr-6">
        <Link href={`/product/${i.slug}`} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-[10px] bg-plate md:h-[130px] md:w-[150px]">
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
            <span className="tag border border-line">{i.grade}</span>
            <span className="tag border border-line">{warrantyFor(i.grade, warranty)}</span>
          </div>
          <span className="num font-display text-base font-bold md:hidden">{naira(i.price)}</span>
          <div className="mt-auto flex items-center justify-between gap-3 pt-1 md:justify-start md:gap-5">
            <div className="md:hidden">
              <Stepper item={i} setQty={setQty} />
            </div>
            <button onClick={() => saveForLater(i.id, i.slug)} className="hidden text-[13px] font-bold md:block">
              Move to saved
            </button>
            <button onClick={() => remove(i.id)} className="text-[13px] font-bold text-muted" aria-label={`Remove ${i.name}`}>
              <span className="hidden md:inline">Remove</span>
              <Icon name="trash" size={18} className="md:hidden" />
            </button>
          </div>
        </div>
        <div className="hidden flex-col items-end gap-3.5 md:flex">
          <RollingNumber value={naira(i.price * i.qty)} className="num font-display text-xl font-bold" />
          <Stepper item={i} setQty={setQty} />
        </div>
      </div>
      {i.care && (
        <div className="flex items-center gap-3 border-t border-line px-3.5 py-3 md:px-5 md:py-3.5">
          <span className="grid h-6 w-6 place-items-center rounded-[6px] bg-ink text-white">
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
    <div className="flex items-center rounded-[10px] border border-line bg-surface">
      <button aria-label="Decrease quantity" disabled={item.qty <= 1} onClick={() => setQty(item.id, item.qty - 1)} className="grid h-11 w-11 place-items-center disabled:text-faint">
        <Icon name="minus" size={15} strokeWidth={2} />
      </button>
      <RollingNumber value={String(item.qty)} className="num w-6 justify-center font-display font-semibold" />
      <button aria-label="Increase quantity" disabled={item.qty >= 9} onClick={() => setQty(item.id, item.qty + 1)} className="grid h-11 w-11 place-items-center disabled:text-faint">
        <Icon name="plus" size={15} strokeWidth={2} />
      </button>
    </div>
  );
}
