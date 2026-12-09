"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/lib/cart";
import { defaultGrade, getProduct, heroSlides, naira } from "@/lib/data";
import { useReducedMotion } from "@/lib/persisted";
import { Icon } from "./icons";

const SLIDE_MS = 4500;
/** Device width on desktop per slide, so the spec lines can reach the device edge. */
const deviceW: Record<string, number> = { "macbook-pro-14-m3": 560, "iphone-15-pro-max": 340, "galaxy-s24-ultra": 440 };
const stagger = [0, 22, 0, 44];

export function HeroCarousel() {
  const [introDone, setIntroDone] = useState(false);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  // Autoplay stops for good once someone picks a slide, and never runs with reduced motion.
  const [stopped, setStopped] = useState(false);
  const reduced = useReducedMotion();
  const lit = introDone || reduced;
  const touchX = useRef<number | null>(null);
  const router = useRouter();
  const { add } = useCart();
  const n = heroSlides.length;

  useEffect(() => {
    const t = setTimeout(() => setIntroDone(true), 900);
    return () => clearTimeout(t);
  }, []);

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
      className="relative h-[560px] overflow-hidden rounded-[28px] border border-black/[0.06] bg-[#FBFBF8] lg:h-[600px] lg:rounded-[32px]"
    >
      {/* faint blueprint grid */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(0,0,0,.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,.035) 1px, transparent 1px)",
          backgroundSize: "12.5% 20%",
        }}
      />

      {heroSlides.map((s, idx) => {
        const on = lit && idx === i;
        const w = deviceW[s.slug] ?? 440;
        return (
          <div
            key={s.slug}
            aria-hidden={!on}
            inert={!on}
            className={`absolute inset-0 transition-opacity duration-700 ${on ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            {/* glow */}
            <div
              aria-hidden
              className="absolute left-1/2 top-[18%] h-[420px] w-[520px] -translate-x-1/2 rounded-full blur-3xl transition-opacity duration-1000 lg:left-[45%] lg:top-[10%] lg:h-[560px] lg:w-[760px]"
              style={{ background: `radial-gradient(closest-side, ${s.glow}55, transparent)`, opacity: on ? 1 : 0 }}
            />

            {/* ---------- Desktop layout ---------- */}
            <div className="hidden lg:block">
              <div
                className="absolute top-[70px] h-[430px] transition-all duration-[1200ms] ease-[cubic-bezier(.2,.8,.2,1)]"
                style={{ left: `calc(45% - ${w / 2}px)`, width: w, transform: on ? "none" : "scale(.82)", opacity: on ? 1 : 0 }}
              >
                <Image src={s.image} alt={s.name} fill priority={idx === 0} sizes="560px" className={`object-contain drop-shadow-[0_30px_40px_rgba(0,0,0,0.18)] ${on ? "animate-[float_6s_ease-in-out_1.2s_infinite]" : ""}`} />
              </div>

              <ul className="absolute top-[110px] flex flex-col gap-9" style={{ left: 48, width: `calc(45% - ${w / 2}px - 48px + 56px)` }}>
                {s.specs.map(([k, v], si) => (
                  <li
                    key={k}
                    className="flex items-center gap-3 transition-all duration-500 ease-[cubic-bezier(.2,.8,.2,1)]"
                    style={{
                      paddingLeft: stagger[si],
                      transform: on ? "none" : "translateX(-24px)",
                      opacity: on ? 1 : 0,
                      transitionDelay: on ? `${600 + si * 90}ms` : "0ms",
                    }}
                  >
                    <div className="shrink-0 rounded-[14px] border border-black/[0.08] bg-white/70 px-3.5 py-2.5 backdrop-blur">
                      <p className="font-mono text-xs tracking-[0.14em] text-accent uppercase">{k}</p>
                      <p className="text-[15px] font-semibold">{v}</p>
                    </div>
                    <span className="h-px flex-1 bg-gradient-to-r from-black/5 to-accent-line" />
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-ink ring-[3px] ring-action" />
                  </li>
                ))}
              </ul>

              <div
                className="absolute right-16 top-1/2 flex w-[340px] flex-col gap-[18px] transition-all duration-700 ease-[cubic-bezier(.2,.8,.2,1)]"
                style={{ opacity: on ? 1 : 0, transform: `translateY(-56%) translateX(${on ? 0 : 24}px)`, transitionDelay: on ? "450ms" : "0ms" }}
              >
                <span className="flex w-fit items-center gap-2 rounded-full border border-accent-line/50 bg-action/20 px-3 py-1.5 font-mono text-xs tracking-[0.08em] text-accent uppercase">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                  {s.eyebrow}
                </span>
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
              <span className="flex w-fit items-center gap-1.5 rounded-full border border-accent-line/50 bg-action/20 px-2.5 py-1 font-mono text-xs tracking-[0.08em] text-accent uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                {s.eyebrow.split(" · ")[0]}
              </span>
              <div
                className="relative mx-auto mt-2 h-[190px] w-full transition-all duration-1000 ease-[cubic-bezier(.2,.8,.2,1)]"
                style={{ transform: on ? "none" : "scale(.85)", opacity: on ? 1 : 0 }}
              >
                <Image src={s.image} alt={s.name} fill priority={idx === 0} sizes="90vw" className="object-contain drop-shadow-[0_20px_30px_rgba(0,0,0,0.18)]" />
              </div>
              <ul className="mt-4 grid grid-cols-2 gap-2">
                {s.specs.map(([k, v], si) => (
                  <li
                    key={k}
                    className="rounded-[14px] border border-black/[0.08] bg-white/70 px-3 py-2 transition-all duration-500"
                    style={{ opacity: on ? 1 : 0, transform: on ? "none" : "translateY(8px)", transitionDelay: on ? `${500 + si * 80}ms` : "0ms" }}
                  >
                    <p className="flex items-center gap-1.5 font-mono text-xs tracking-[0.12em] text-accent uppercase">
                      <span className="h-1.5 w-1.5 rounded-full bg-accent-line" />
                      {k}
                    </p>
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
        {heroSlides.map((s, idx) => (
          <button key={s.slug} onClick={() => show(idx)} className="flex w-[150px] flex-col gap-2 text-left" aria-label={`Show ${s.name}`}>
            <span className="relative h-0.5 w-full overflow-hidden rounded bg-black/10">
              {lit && idx < i && <span className="absolute inset-0 bg-accent-line" />}
              {lit && idx === i && (
                <span
                  key={`${i}-${paused}`}
                  className="absolute inset-0 origin-left bg-accent-line"
                  style={stopped || reduced ? undefined : { animation: `progress ${SLIDE_MS}ms linear forwards`, animationPlayState: paused ? "paused" : "running" }}
                />
              )}
            </span>
            <span className="flex gap-2 text-[13px] font-semibold">
              <span className={`font-mono text-xs ${lit && idx === i ? "text-accent" : "text-faint"}`}>0{idx + 1}</span>
              <span className={lit && idx === i ? "text-ink" : "text-faint"}>{s.name}</span>
            </span>
          </button>
        ))}
      </div>
      <div className={`absolute bottom-5 right-12 hidden gap-2.5 transition-opacity lg:flex ${lit ? "opacity-100" : "opacity-30"}`}>
        <button onClick={() => go(-1)} aria-label="Previous" className="grid h-11 w-11 place-items-center rounded-full border border-black/10 bg-white transition hover:bg-ground">
          <Icon name="left" size={18} strokeWidth={2} />
        </button>
        <button onClick={() => go(1)} aria-label="Next" className="grid h-11 w-11 place-items-center rounded-full border border-black/10 bg-black/[0.06] transition hover:bg-black/10">
          <Icon name="right" size={18} strokeWidth={2} />
        </button>
      </div>
      <div className="absolute bottom-4 left-4 flex gap-1.5 lg:hidden">
        {heroSlides.map((s, idx) => (
          <button
            key={s.slug}
            onClick={() => show(idx)}
            aria-label={`Show ${s.name}`}
            className={`h-1 rounded-full transition-all duration-300 ${lit && idx === i ? "w-9 bg-accent-line" : "w-3.5 bg-black/20"}`}
          />
        ))}
      </div>

      {/* Dark intro: darkness to light */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 grid place-items-center bg-hero-dark transition-opacity duration-[1200ms] ease-[cubic-bezier(.2,.8,.2,1)] ${lit ? "opacity-0" : "opacity-100"}`}
      >
        <span className="font-mono text-xs tracking-[0.4em] text-white/55 lg:text-[13px]">TRENDING THIS WEEK</span>
      </div>
    </section>
  );
}
