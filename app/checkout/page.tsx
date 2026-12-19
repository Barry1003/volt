"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Logo, MobileActionBar, MobileBar } from "@/components/chrome";
import { Icon, IconName } from "@/components/icons";
import { RollingNumber } from "@/components/RollingNumber";
import { Order, useCart } from "@/lib/cart";
import { deliveryFee, plural } from "@/lib/cart-math";
import { careFor, naira, STORE_ADDRESS } from "@/lib/data";
import { shortDate } from "@/lib/dates";
import { expressOpen, LAGOS, relDay, standardDeliveryDay } from "@/lib/delivery";
import { hourLabel, payMethods } from "@/lib/shop-settings";
import { makeId } from "@/lib/ids";
import { discountFor } from "@/lib/promo";
import { setFees, setStoreInfo, useStoreInfo } from "@/lib/store-info";
import { initializePayment, submitOrder, type SoldOutLine } from "@/lib/sync";
import { useNow } from "@/lib/persisted";
import { isEmail, isNigerianPhone } from "@/lib/validate";

type Form = { name: string; phone: string; email: string; street: string; area: string; city: string; state: string; note: string };
const STATES = ["Lagos", "Ogun", "Oyo", "FCT Abuja", "Rivers", "Kano", "Enugu", "Delta"];

export default function CheckoutPage() {
  const { items, itemsTotal, subtotal, ready, saveOrder, remove, promo, setPromo } = useCart();
  /** Why the last try didn't go through, when the server changed something (a promo code, the delivery fee). */
  const [notice, setNotice] = useState<{ title: string; text: string } | null>(null);
  const info = useStoreInfo();
  const { fees } = info;
  const storeAddress = info.contact.address ?? `${STORE_ADDRESS}, Lagos`;
  const [placing, setPlacing] = useState(false);
  const [soldOut, setSoldOut] = useState<SoldOutLine[]>([]);
  const soldOutRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [form, setForm] = useState<Form>({ name: "", phone: "", email: "", street: "", area: "", city: "Lagos", state: "Lagos", note: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [speedChoice, setSpeed] = useState<Order["speed"]>("standard");
  const [methodChoice, setMethod] = useState<Order["method"]>("card");
  const [summaryOpen, setSummaryOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const now = useNow();

  const inLagos = form.state === LAGOS;
  const expressOk = now ? expressOpen(now, form.state, info.delivery) : inLagos && info.delivery.express;
  // Express falls back to standard when it is past the cutoff or the address is outside Lagos; pickup when the owner switched it off.
  const speed: Order["speed"] = (speedChoice === "express" && !expressOk) || (speedChoice === "pickup" && !info.pickup) ? "standard" : speedChoice;
  const baseDelivery = deliveryFee(subtotal, "standard", fees);
  const delivery = deliveryFee(subtotal, speed, fees);
  const standardDay = now ? standardDeliveryDay(now, info.delivery) : null;
  const standardTitle = !inLagos ? "Standard · 2 to 4 days" : standardDay && now ? `Standard · ${relDay(standardDay, now)}` : "Standard";
  const standardSub = !inLagos ? `Delivery to ${form.state} by courier` : standardDay ? `Arrives by 6pm, ${shortDate(standardDay)}` : "Arrives by 6pm";
  const discount = promo ? discountFor(promo, { itemsTotal, subtotal, delivery }) : 0;
  const total = subtotal + delivery - discount;
  // Ways to pay the owner has on; pay on delivery drops out above its limit.
  const methods = payMethods(info.payments, total);
  const method: Order["method"] = methods.includes(methodChoice) ? methodChoice : (methods[0] ?? "card");
  const codOverLimit = info.payments.cod && !methods.includes("cod");
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const validate = () => {
    const e: Partial<Record<keyof Form, string>> = {};
    if (form.name.trim().length < 2) e.name = "Enter your full name.";
    if (!isNigerianPhone(form.phone)) e.phone = "Enter an 11-digit phone number, like 0803 412 5590.";
    if (!isEmail(form.email)) e.email = "Enter an email address, like name@gmail.com.";
    if (speed !== "pickup") {
      if (!form.street.trim()) e.street = "Enter your street address.";
      if (!form.area.trim()) e.area = "Enter your area, like Yaba.";
    }
    return e;
  };

  const placeOrder = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (placing) return;
    const e = validate();
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    const order: Order = {
      id: makeId("VLT"),
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      area: speed === "pickup" ? STORE_ADDRESS : form.area.trim(),
      street: speed === "pickup" ? STORE_ADDRESS : form.street.trim(),
      state: speed === "pickup" ? LAGOS : form.state,
      placedAt: new Date().toISOString(),
      speed,
      method,
      items,
      subtotal,
      delivery,
      promoCode: discount > 0 ? promo!.code : null,
      discount,
      total,
    };
    setPlacing(true);
    setSoldOut([]);
    setNotice(null);
    const answer = await submitOrder(order);
    if (answer.promo) {
      // The code stopped working since it was added (ended, used up): drop it and show the new total.
      setPlacing(false);
      setPromo(null);
      setNotice({ title: "Your promo code was removed", text: `${answer.promo} The total below is without it. Nothing was charged.` });
      requestAnimationFrame(() => soldOutRef.current?.focus());
      return;
    }
    if (answer.fees) {
      // Staff changed the delivery fees while this page was open: show the new total before placing the order.
      setPlacing(false);
      setFees(answer.fees);
      setNotice({ title: "The delivery fee has changed", text: "We've updated the total below. Check it, then place your order again. Nothing was charged." });
      requestAnimationFrame(() => soldOutRef.current?.focus());
      return;
    }
    if (answer.changed) {
      // The owner switched off a delivery option or way to pay while this page was open.
      setPlacing(false);
      if (answer.store) setStoreInfo(answer.store);
      setNotice({ title: "Something changed at the store", text: `${answer.changed} Nothing was charged.` });
      requestAnimationFrame(() => soldOutRef.current?.focus());
      return;
    }
    if (answer.soldOut.length) {
      setPlacing(false);
      setSoldOut(answer.soldOut);
      requestAnimationFrame(() => soldOutRef.current?.focus());
      return;
    }
    saveOrder(order);
    setPromo(null);

    // Card and transfer: try Paystack; COD skips straight to the processing page.
    if (order.method !== "cod") {
      const url = await initializePayment(order.id);
      if (url) {
        // Redirect to Paystack's hosted payment page.
        window.location.assign(url);
        return;
      }
      // Paystack not configured or errored — fall through to the processing page.
    }
    router.push("/checkout/processing");
  };

  if (ready && items.length === 0) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="font-display text-2xl font-bold">There’s nothing to check out</h1>
        <p className="font-medium text-muted">Add a phone or laptop to your cart first.</p>
        <Link href="/shop" className="btn btn-primary mt-2 px-6 py-3.5 text-sm">
          Browse gadgets
        </Link>
      </main>
    );
  }

  const summary = (
    <div className="flex flex-col gap-4">
      {items.map((i) => (
        <div key={i.id} className="flex items-center gap-3.5">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[10px] bg-plate">
            <Image src={i.image} alt="" fill sizes="64px" className="object-contain p-1.5" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-bold">
              {i.qty > 1 ? `${i.qty} × ` : ""}
              {i.name}
            </span>
            <span className="truncate text-xs font-medium text-muted">
              {i.grade} · {i.variant}
              {i.care ? " · + Volt Care" : ""}
            </span>
          </div>
          <span className="num text-sm font-bold">{naira((i.price + (i.care ? careFor(i.kind) : 0)) * i.qty)}</span>
        </div>
      ))}
      <dl className="flex flex-col gap-2.5 border-t border-line pt-4 text-[15px]">
        <div className="flex justify-between">
          <dt className="font-medium text-muted">Subtotal</dt>
          <dd className="num font-bold">{naira(subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="font-medium text-muted">Delivery · {speed === "standard" ? "Standard" : speed === "express" ? "Express" : "Pickup"}</dt>
          <dd className={`num font-bold ${delivery ? "" : "text-success"}`}>{delivery ? naira(delivery) : "Free"}</dd>
        </div>
        {discount > 0 && (
          <div className="flex justify-between">
            <dt className="font-medium text-muted">
              Promo <span className="font-mono text-[13px]">{promo!.code}</span>
            </dt>
            <dd className="num font-bold text-success">−{naira(discount)}</dd>
          </div>
        )}
      </dl>
    </div>
  );

  return (
    <>
      <header className="sticky top-0 z-40 hidden border-b border-line bg-ground md:block">
        <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between px-8">
          <Link href="/cart" className="flex items-center gap-1.5 text-sm font-bold">
            <Icon name="left" size={16} strokeWidth={2} /> Back to cart
          </Link>
          <Logo />
          <span className="flex items-center gap-1.5 text-sm font-semibold text-ink-2">
            <Icon name="lock" size={16} /> Secure checkout
          </span>
        </div>
      </header>
      <MobileBar
        title="Checkout"
        right={
          <span className="flex items-center gap-1 text-[13px] font-semibold text-ink-2">
            <Icon name="lock" size={14} /> Secure
          </span>
        }
      />

      <form ref={formRef} onSubmit={placeOrder} noValidate className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-4 px-4 pb-40 pt-2 lg:flex-row lg:items-start lg:gap-10 lg:px-8 lg:pb-24 lg:pt-10">
        {/* mobile summary toggle */}
        <div className="card flex flex-col gap-4 px-4 py-3.5 lg:hidden">
          <button
            type="button"
            onClick={() => setSummaryOpen((v) => !v)}
            aria-expanded={summaryOpen}
            aria-controls="order-summary"
            className="flex min-h-11 w-full items-center gap-2.5 text-left"
          >
            <span className="flex-1 text-[15px] font-bold">Your order · {plural(items.length, "item")}</span>
            <span className="num text-[15px] font-bold">{naira(total)}</span>
            <Icon name="down" size={18} className={`text-muted transition-transform ${summaryOpen ? "rotate-180" : ""}`} />
          </button>
          {summaryOpen && (
            <div id="order-summary">
              {summary}
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-4 md:gap-5">
          <h1 className="hidden font-display text-[40px] font-bold tracking-[-0.03em] lg:block">Checkout</h1>

          {notice && (
            <div ref={soldOutRef} tabIndex={-1} role="alert" className="card flex flex-col gap-1 border-danger/40 px-4 py-4 outline-none md:px-6">
              <p className="text-[15px] font-bold">{notice.title}</p>
              <p className="text-sm text-ink-2">{notice.text}</p>
            </div>
          )}
          {soldOut.length > 0 && (
            <div ref={soldOutRef} tabIndex={-1} role="alert" className="card flex flex-col gap-3 border-danger/40 px-4 py-4 outline-none md:px-6">
              <p className="text-[15px] font-bold">
                {soldOut.length === 1 ? "This just sold out" : "These just sold out"}
              </p>
              <ul className="flex flex-col gap-2">
                {soldOut.map((l) => (
                  <li key={l.id} className="flex items-center justify-between gap-3 text-[15px]">
                    <span className="min-w-0">
                      <span className="font-semibold">{l.name}</span>
                      <span className="text-muted"> · {l.grade} · {l.variant}</span>
                    </span>
                    {items.some((i) => i.id === l.id) && (
                      <button type="button" onClick={() => { remove(l.id); setSoldOut((x) => x.filter((y) => y.id !== l.id)); }} className="btn btn-outline min-h-11 shrink-0 px-4 text-sm">
                        Remove
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              <p className="text-sm text-ink-2">Nothing was charged. Remove it, or go back to the product to pick another colour, size or grade.</p>
            </div>
          )}

          <Section n={1} title="Contact">
            <div className="grid gap-3.5 md:grid-cols-2">
              <Field label="Full name" name="name" value={form.name} onChange={set("name")} error={errors.name} autoComplete="name" placeholder="Adaeze Okafor" />
              <Field label="Phone number" name="phone" type="tel" inputMode="tel" value={form.phone} onChange={set("phone")} error={errors.phone} autoComplete="tel" placeholder="0803 412 5590" />
            </div>
            <Field label="Email for your receipt" name="email" type="email" inputMode="email" value={form.email} onChange={set("email")} error={errors.email} autoComplete="email" placeholder="you@gmail.com" />
          </Section>

          <Section n={2} title="Delivery speed">
            <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Delivery speed">
              <Choice icon="truck" on={speed === "standard"} onClick={() => setSpeed("standard")} title={standardTitle} sub={standardSub} price={baseDelivery ? naira(baseDelivery) : "Free"} />
              {info.delivery.express && (
                <Choice
                  icon="bolt"
                  on={speed === "express"}
                  disabled={!expressOk}
                  onClick={() => setSpeed("express")}
                  title="Express · today"
                  sub={!inLagos ? "Lagos addresses only" : expressOk ? "Arrives within 4 hours" : `Order before ${hourLabel(info.delivery.expressCutoff)} for same-day delivery`}
                  price={naira(fees.express)}
                />
              )}
              {info.pickup && <Choice icon="store" on={speed === "pickup"} onClick={() => setSpeed("pickup")} title="Pick up from our store" sub={`Ready in 2 hours, ${storeAddress}`} price="Free" />}
            </div>
          </Section>

          {speed !== "pickup" && (
            <Section n={3} title="Delivery address">
              <Field label="Street address" name="street" value={form.street} onChange={set("street")} error={errors.street} autoComplete="street-address" placeholder="14 Herbert Macaulay Way" />
              <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3">
                <Field label="Area" name="area" value={form.area} onChange={set("area")} error={errors.area} placeholder="Yaba" />
                <Field label="City" name="city" value={form.city} onChange={set("city")} className="hidden md:flex" />
                <label className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-bold">State</span>
                  <span className="relative">
                    <select name="state" value={form.state} onChange={set("state")} className="input appearance-none pr-10">
                      {STATES.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                    <Icon name="down" size={18} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted" />
                  </span>
                </label>
              </div>
              <Field label="Landmark or delivery note (optional)" name="note" value={form.note} onChange={set("note")} placeholder="Opposite the filling station, gate is blue" />
            </Section>
          )}

          <Section n={speed === "pickup" ? 3 : 4} title="Payment">
            <div className={`grid gap-2.5 ${methods.length === 3 ? "md:grid-cols-3" : methods.length === 2 ? "md:grid-cols-2" : ""}`} role="radiogroup" aria-label="Payment method">
              {methods.includes("card") && <Choice icon="card" on={method === "card"} onClick={() => setMethod("card")} title="Card" sub="Visa, Mastercard, Verve" tile />}
              {methods.includes("transfer") && <Choice icon="bank" on={method === "transfer"} onClick={() => setMethod("transfer")} title="Bank transfer" sub="Pay to a one-time account" tile />}
              {methods.includes("cod") && <Choice icon="cash" on={method === "cod"} onClick={() => setMethod("cod")} title="Pay on delivery" sub="Cash or transfer at the door" tile />}
            </div>
            {codOverLimit && info.payments.codMax != null && (
              <p className="text-[13px] font-medium text-muted">Pay on delivery is for orders up to {naira(info.payments.codMax)}.</p>
            )}
            <p className="flex items-start gap-2.5 rounded-[10px] border border-line px-3.5 py-3 text-[13px] font-medium leading-[19px] text-ink-2">
              <Icon name="lock" size={16} className="mt-0.5 shrink-0" />
              {method === "card"
                ? "You’ll enter your card details on the secure payment screen after you place the order. We never store them."
                : method === "transfer"
                  ? "After you place the order we’ll show a one-time account number. Your order is confirmed as soon as the transfer lands."
                  : "Pay the rider by cash or transfer when your order arrives. Please check the device before paying."}
            </p>
          </Section>
        </div>

        <aside className="card hidden w-[440px] shrink-0 flex-col gap-[18px] px-7 py-7 lg:sticky lg:top-[100px] lg:flex">
          <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em]">Your order</h2>
          {summary}
          <div className="flex items-center justify-between border-t border-line pt-4">
            <span className="text-[17px] font-bold">Total to pay</span>
            <RollingNumber value={naira(total)} className="num font-display text-[28px] font-bold" />
          </div>
          <button type="submit" disabled={placing} className="disabled:opacity-70 btn btn-primary py-[18px] text-base">
            <span className="num">{placing ? "Placing your order…" : `Place order · ${naira(total)}`}</span>
          </button>
          <p className="text-center text-xs font-medium leading-[18px] text-muted">By placing your order you agree to our 7-day returns and warranty terms.</p>
        </aside>

        <MobileActionBar>
          <button type="submit" disabled={placing} className="disabled:opacity-70 btn btn-primary w-full py-4 text-base">
            <span className="num">{placing ? "Placing your order…" : `Place order · ${naira(total)}`}</span>
          </button>
          <p className="mt-2 text-center text-xs font-medium text-muted">7-day returns · warranty on every device</p>
        </MobileActionBar>
      </form>
    </>
  );
}

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="card flex flex-col gap-4 px-4 py-5 md:gap-[18px] md:px-7 md:py-7">
      <h2 className="flex items-center gap-3">
        <span className="grid h-6 min-w-6 place-items-center rounded-[6px] bg-ink px-1.5 text-xs font-bold text-white">{n}</span>
        <span className="font-display text-lg font-semibold tracking-[-0.02em] md:text-xl">{title}</span>
      </h2>
      {children}
    </section>
  );
}

function Field({
  label,
  error,
  className = "",
  ...props
}: { label: string; error?: string; className?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = `f-${props.name}`;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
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

function Choice({
  icon,
  on,
  onClick,
  title,
  sub,
  price,
  tile,
  disabled,
}: {
  icon: IconName;
  on: boolean;
  disabled?: boolean;
  onClick: () => void;
  title: string;
  sub: string;
  price?: string;
  tile?: boolean;
}) {
  const radio = (
    <span className={`grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full border-[1.5px] transition ${on ? "border-ink" : "border-ink/25"}`}>
      <span className={`h-2.5 w-2.5 rounded-full bg-ink transition-transform ${on ? "scale-100" : "scale-0"}`} />
    </span>
  );
  return (
    <button type="button" role="radio" aria-checked={on} disabled={disabled} onClick={onClick} className={`option flex gap-3.5 px-4 py-4 disabled:cursor-not-allowed disabled:opacity-50 ${tile ? "md:flex-col md:gap-2" : "items-center"}`}>
      {tile ? (
        <>
          <span className="flex items-center gap-3.5 md:w-full md:justify-between">
            <span className="md:hidden">{radio}</span>
            <Icon name={icon} size={22} />
            <span className="hidden md:block">{radio}</span>
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="text-[15px] font-bold">{title}</span>
            <span className="text-[13px] font-medium text-muted">{sub}</span>
          </span>
        </>
      ) : (
        <>
          {radio}
          <Icon name={icon} size={20} />
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="text-[15px] font-bold">{title}</span>
            <span className="text-[13px] font-medium text-muted">{sub}</span>
          </span>
          {price && <span className={`num text-[15px] font-bold ${price === "Free" ? "text-success" : ""}`}>{price}</span>}
        </>
      )}
    </button>
  );
}
