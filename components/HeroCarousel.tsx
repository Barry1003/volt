"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/lib/cart";
import { defaultGrade, heroSlides, naira, type Product } from "@/lib/data";
import { useReducedMotion } from "@/lib/persisted";
import { Icon } from "./icons";

const SLIDE_MS = 4500;
/** Device width on desktop per slide, so the spec lines can reach the device edge. */
const deviceW: Record<string, number> = { "macbook-pro-14-m3": 560, "iphone-15-pro-max": 340, "galaxy-s24-ultra": 440 };
const stagger = [0, 22, 0, 44];

/** products: what is on sale; a slide whose product is off sale is left out. */
export function HeroCarousel({ products }: { products: Product[] }) {
  const getProduct = (slug: string) => products.find((p) => p.slug === slug);
  const slides = heroSlides.filter((s) => getProduct(s.slug));
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  // Autoplay stops for good once someone picks a slide, and never runs with reduced motion.
  const [stopped, setStopped] = useState(false);
  const reduced = useReducedMotion();
  const lit = true;
  const touchX = useRef<number | null>(null);
  const router = useRouter();
  const { add } = useCart();
  const n = slides.length;

  useEffect(() => {
    if (!lit || paused || stopped || reduced) return;
    const t = setTimeout(() => setI((v) => (v + 1) % n), SLIDE_MS);
    return () => clearTimeout(t);
  }, [lit, paused, stopped, reduced, i, n]);

  const go = (d: number) => {
    setStopped(true);
    setI((v) => (v + d + n) % n);
  };
  const show = (idx: number) => {
    setStopped(true);
    setI(idx);
  };

  const buyNow = (slug: string) => {
    const p = getProduct(slug);
    if (!p) return;
    add(
      {
        slug: p.slug,
        name: p.name,
        brand: p.brand,
        kind: p.kind,
        variant: `${p.colors[0].name} · ${p.storage}`,
        grade: defaultGrade(p.condition),
        price: p.price,
        image: p.image,
        care: false,
      },
      { silent: true },
    );
    router.push("/cart");
  };

  if (!n) return null;
  return (
    <section
      aria-roledescription="carousel"
      aria-label="Trending this week"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current == null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        touchX.current = null;
      }}
      className="relative h-[560px] overflow-hidden rounded-[24px] border border-line bg-surface lg:h-[600px]"
    >
      {slides.map((s, idx) => {
        const on = lit && idx === i;
        const w = deviceW[s.slug] ?? 440;
        return (
          <div
            key={s.slug}
            aria-hidden={!on}
            inert={!on}
            className={`absolute inset-0 transition-opacity duration-700 ${on ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            {/* ---------- Desktop layout ---------- */}
            <div className="hidden lg:block">
              <div
                className="absolute top-[70px] h-[430px] transition-[transform,opacity] duration-[420ms] ease-[cubic-bezier(.2,.8,.2,1)]"
                style={{ left: `calc(45% - ${w / 2}px)`, width: w, transform: on ? "none" : "translateX(24px)", opacity: on ? 1 : 0 }}
              >
                <Image src={s.image} alt={s.name} fill priority={idx === 0} sizes="560px" className="object-contain drop-shadow-[0_24px_30px_rgba(0,0,0,0.14)]" />
              </div>

              <ul className="absolute top-[110px] flex flex-col gap-9" style={{ left: 48, width: `calc(45% - ${w / 2}px - 48px + 56px)` }}>
                {s.specs.map(([k, v], si) => (
                  <li
                    key={k}
                    className="flex items-center gap-3 transition-[transform,opacity] duration-[280ms] ease-[cubic-bezier(.2,.8,.2,1)]"
                    style={{
                      paddingLeft: stagger[si],
                      transform: on ? "none" : "translateX(-12px)",
                      opacity: on ? 1 : 0,
                      transitionDelay: on ? `${200 + si * 30}ms` : "0ms",
                    }}
                  >
                    <div className="shrink-0 rounded-[10px] border border-line bg-surface px-3.5 py-2.5">
                      <p className="text-xs font-semibold text-muted-2">{k}</p>
                      <p className="text-[15px] font-semibold">{v}</p>
                    </div>
                    {/* the leader line draws from the label to the device */}
                    <span
                      className="h-px flex-1 origin-left bg-ink/30 transition-transform duration-[420ms] ease-[cubic-bezier(.2,.8,.2,1)]"
                      style={{ transform: on ? "scaleX(1)" : "scaleX(0)", transitionDelay: on ? `${300 + si * 30}ms` : "0ms" }}
                    />
                    <span className="h-2 w-2 shrink-0 rounded-full bg-ink ring-4 ring-surface" />
                  </li>
                ))}
              </ul>

              <div
                className="absolute right-16 top-1/2 flex w-[340px] flex-col gap-[18px] transition-[transform,opacity] duration-[420ms] ease-[cubic-bezier(.2,.8,.2,1)]"
                style={{ opacity: on ? 1 : 0, transform: `translateY(-56%) translateX(${on ? 0 : 16}px)`, transitionDelay: on ? "120ms" : "0ms" }}
              >
                <span className="label">{s.eyebrow}</span>
                <h2 className="font-display text-[44px] font-bold leading-[1.1] tracking-[-0.03em]">{s.name}</h2>
                <p className="font-medium text-muted">{s.subtitle}</p>
                <p className="flex items-center gap-2 text-[13px] font-medium text-muted">
                  <Icon name="shield" size={16} />
                  {s.condition}
                </p>
                <p className="flex items-baseline gap-3">
                  <span className="num font-display text-[34px] font-bold">{naira(s.price)}</span>
                  <span className="num text-[15px] font-medium text-faint line-through">{naira(s.old)}</span>
                </p>
                <div className="flex gap-3">
                  <button onClick={() => buyNow(s.slug)} className="btn btn-primary px-6 py-[15px] text-[15px]">
                    Buy now <Icon name="arrow" size={18} strokeWidth={2} />
                  </button>
                  <Link href={`/product/${s.slug}`} className="btn btn-outline px-6 py-[15px] text-[15px]">
                    View details
                  </Link>
                </div>
              </div>
            </div>

            {/* ---------- Mobile layout ---------- */}
            <div className="flex h-full flex-col px-4 pb-10 pt-4 lg:hidden">
              <span className="label">{s.eyebrow.split(" · ")[0]}</span>
              <div
                className="relative mx-auto mt-2 h-[190px] w-full transition-[transform,opacity] duration-[420ms] ease-[cubic-bezier(.2,.8,.2,1)]"
                style={{ transform: on ? "none" : "translateX(24px)", opacity: on ? 1 : 0 }}
              >
                <Image src={s.image} alt={s.name} fill priority={idx === 0} sizes="90vw" className="object-contain drop-shadow-[0_16px_22px_rgba(0,0,0,0.14)]" />
              </div>
              <ul className="mt-4 grid grid-cols-2 gap-2">
                {s.specs.map(([k, v], si) => (
                  <li
                    key={k}
                    className="rounded-[10px] border border-line bg-surface px-3 py-2 transition-[transform,opacity] duration-[280ms]"
                    style={{ opacity: on ? 1 : 0, transform: on ? "none" : "translateY(8px)", transitionDelay: on ? `${150 + si * 30}ms` : "0ms" }}
                  >
                    <p className="text-xs font-semibold text-muted-2">{k}</p>
                    <p className="line-clamp-2 text-[12.5px] font-semibold leading-[16px]">{v}</p>
                  </li>
                ))}
              </ul>
              <h2 className="mt-4 font-display text-2xl font-bold tracking-[-0.03em]">{s.name}</h2>
              <div className="mt-2 flex items-center justify-between">
                <span className="num font-display text-[22px] font-bold">{naira(s.price)}</span>
                <button onClick={() => buyNow(s.slug)} className="btn btn-primary px-4 py-3 text-[13px]">
                  Buy now <Icon name="arrow" size={14} strokeWidth={2} />
                </button>
              </div>
            </div>
          </div>
        );
      })}

      {/* Controls */}
      <div className={`absolute bottom-6 left-12 hidden items-center gap-5 transition-opacity duration-700 lg:flex ${lit ? "opacity-100" : "opacity-30"}`}>
        {slides.map((s, idx) => (
          <button key={s.slug} onClick={() => show(idx)} className="flex min-h-11 w-[150px] flex-col justify-center gap-2 text-left" aria-label={`Show ${s.name}`} aria-current={idx === i}>
            <span className="relative h-0.5 w-full overflow-hidden rounded bg-black/10">
              {lit && idx < i && <span className="absolute inset-0 bg-ink" />}
              {lit && idx === i && (
                <span
                  key={`${i}-${paused}`}
                  className="absolute inset-0 origin-left bg-ink"
                  style={stopped || reduced ? undefined : { animation: `progress ${SLIDE_MS}ms linear forwards`, animationPlayState: paused ? "paused" : "running" }}
                />
              )}
            </span>
            <span className="flex gap-2 text-[13px] font-semibold">
              <span className={lit && idx === i ? "text-ink" : "text-muted-2"}>{s.name}</span>
            </span>
          </button>
        ))}
      </div>
      <div className={`absolute bottom-5 right-12 hidden gap-2.5 transition-opacity lg:flex ${lit ? "opacity-100" : "opacity-30"}`}>
        <button onClick={() => go(-1)} aria-label="Previous" className="grid h-11 w-11 place-items-center rounded-[10px] border border-line bg-surface transition-colors duration-150 hover:border-black/25">
          <Icon name="left" size={18} strokeWidth={2} />
        </button>
        <button onClick={() => go(1)} aria-label="Next" className="grid h-11 w-11 place-items-center rounded-[10px] border border-line bg-surface transition-colors duration-150 hover:border-black/25">
          <Icon name="right" size={18} strokeWidth={2} />
        </button>
      </div>
      <div className="absolute bottom-0 left-2 flex lg:hidden">
        {slides.map((s, idx) => (
          <button key={s.slug} onClick={() => show(idx)} aria-label={`Show ${s.name}`} aria-current={idx === i} className="grid h-11 w-11 place-items-center">
            <span className="h-1 w-8 overflow-hidden rounded-full bg-black/15">
              <span
                className="block h-full origin-left rounded-full bg-ink transition-transform duration-[280ms] ease-[cubic-bezier(.2,.8,.2,1)]"
                style={{ transform: `scaleX(${idx === i ? 1 : 0})` }}
              />
            </span>
          </button>
        ))}
      </div>

    </section>
  );
}
