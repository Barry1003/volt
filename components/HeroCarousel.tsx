"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/lib/cart";
import { defaultGrade, naira, type Product } from "@/lib/data";
import type { HeroSlideView } from "@/lib/hero-config";
import { useReducedMotion } from "@/lib/persisted";
import { Icon } from "./icons";
import { HeroFeatureLeaders } from "./HeroFeatureLeaders";
import { PhotoStudioView } from "./PhotoStudioView";

const HeroDeviceView = dynamic(() => import("./3d/HeroDeviceView").then((m) => m.HeroDeviceView), { ssr: false });

const FEATURE_MS = 2800;
const HOME_EVENT = "volt:home";

/** Products determine live price and availability; settings choose the hero artwork and labels. */
export function HeroCarousel({ products, slides }: { products: Product[]; slides: HeroSlideView[] }) {
  const getProduct = (slug: string) => products.find((p) => p.slug === slug);
  const [i, setI] = useState(0);
  const [featureIndex, setFeatureIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [visualMode, setVisualMode] = useState<"mobile" | "tablet" | "desktop">("mobile");
  const reduced = useReducedMotion();
  const lit = true;
  const touchX = useRef<number | null>(null);
  const router = useRouter();
  const { add } = useCart();
  const n = slides.length;
  const activeSlideIndex = n ? i % n : 0;
  const activeFeatures = slides[activeSlideIndex]?.features.length ?? 0;
  const activeFeatureIndex = activeFeatures ? Math.min(featureIndex, activeFeatures - 1) : 0;

  useEffect(() => {
    const home = () => { setI(0); setFeatureIndex(0); };
    window.addEventListener(HOME_EVENT, home);
    return () => window.removeEventListener(HOME_EVENT, home);
  }, []);

  useEffect(() => {
    const update = () => setVisualMode(window.innerWidth >= 1280 ? "desktop" : window.innerWidth >= 768 ? "tablet" : "mobile");
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    if (!n || !lit || hovered || userPaused || reduced) return;
    const t = setTimeout(() => {
      if (activeFeatureIndex + 1 < activeFeatures) setFeatureIndex(activeFeatureIndex + 1);
      else { setFeatureIndex(0); setI((v) => (v + 1) % n); }
    }, FEATURE_MS);
    return () => clearTimeout(t);
  }, [lit, hovered, userPaused, reduced, activeFeatureIndex, activeFeatures, activeSlideIndex, n]);

  const go = (d: number) => {
    setI((v) => (v + d + n) % n);
    setFeatureIndex(0);
  };
  const show = (idx: number) => {
    setI(idx);
    setFeatureIndex(0);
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
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current == null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        touchX.current = null;
      }}
      className="relative h-[560px] overflow-hidden rounded-[24px] border border-line bg-surface md:h-[620px] xl:h-[600px]"
    >
      {slides.map((s, idx) => {
        const on = lit && idx === activeSlideIndex;
        const w = s.kind === "laptop" ? 560 : 440;
        return (
          <div
            key={s.slug}
            aria-hidden={!on}
            inert={!on}
            className={`absolute inset-0 transition-opacity duration-700 ${on ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            {/* ---------- Desktop layout ---------- */}
            <div className="hidden xl:block">
              <div
                className="absolute top-[70px] h-[430px] transition-[transform,opacity] duration-[420ms] ease-[cubic-bezier(.2,.8,.2,1)]"
                style={{ left: `calc(45% - ${w / 2}px)`, width: w, transform: on ? "none" : "translateX(24px)", opacity: on ? 1 : 0 }}
              >
                {s.presentation === "studio" ? (
                  <PhotoStudioView image={s.image} name={s.name} priority={idx === 0} />
                ) : on && visualMode === "desktop" ? (
                  <HeroDeviceView slug={s.slug} image={s.image} name={s.name} priority={idx === 0} className="h-full w-full" />
                ) : null}
              </div>
              <HeroFeatureLeaders features={s.features} viewportWidth={w} active={on} activeIndex={on ? activeFeatureIndex : 0} />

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
            <div className="flex h-full flex-col px-4 pb-10 pt-4 xl:hidden">
              <span className="label">{s.eyebrow.split(" · ")[0]}</span>
              <div
                className="relative mx-auto mt-2 h-[190px] w-full transition-[transform,opacity] duration-[420ms] ease-[cubic-bezier(.2,.8,.2,1)] md:h-[250px]"
                style={{ transform: on ? "none" : "translateX(24px)", opacity: on ? 1 : 0 }}
              >
                <div className="relative h-full w-full md:hidden">
                  <Image src={s.image} alt={s.name} fill loading={idx === 0 ? "eager" : "lazy"} sizes="90vw" className="object-contain drop-shadow-[0_16px_22px_rgba(0,0,0,0.14)]" />
                </div>
                <div className="hidden h-full w-full md:block">
                  {s.presentation === "studio" ? <PhotoStudioView image={s.image} name={s.name} priority={idx === 0} /> : on && visualMode === "tablet" ? <HeroDeviceView slug={s.slug} image={s.image} name={s.name} tablet /> : null}
                </div>
              </div>
              <ul className="mt-4 grid grid-cols-2 gap-2">
                {s.features.map(({ label, value }, si) => (
                  <li
                    key={`${label}-${si}`}
                    data-active={on && si === activeFeatureIndex}
                    className={`rounded-[10px] border bg-surface px-3 py-2 transition-[transform,opacity,border-color,box-shadow] duration-[420ms] ${on && si === activeFeatureIndex ? "border-ink/50 shadow-[0_4px_18px_rgba(0,0,0,0.08)]" : "border-line"}`}
                    style={{ opacity: on ? si === activeFeatureIndex ? 1 : .56 : 0, transform: on ? si === activeFeatureIndex ? "translateY(-2px)" : "none" : "translateY(8px)" }}
                  >
                    <p className="text-xs font-semibold text-muted-2">{label}</p>
                    <p className="line-clamp-2 text-[12.5px] font-semibold leading-[16px]">{value}</p>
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
      <div className={`absolute bottom-6 left-12 hidden items-center gap-5 transition-opacity duration-700 xl:flex ${lit ? "opacity-100" : "opacity-30"}`}>
        {slides.map((s, idx) => (
          <button key={s.slug} onClick={() => show(idx)} className="flex min-h-11 w-[150px] flex-col justify-center gap-2 text-left" aria-label={`Show ${s.name}`} aria-current={idx === activeSlideIndex}>
            <span className="relative h-0.5 w-full overflow-hidden rounded bg-black/10">
              {lit && idx < activeSlideIndex && <span className="absolute inset-0 bg-ink" />}
              {lit && idx === activeSlideIndex && (
                <span
                  key={s.slug}
                  className="absolute inset-0 origin-left bg-ink"
                  style={reduced ? undefined : { animation: `progress ${FEATURE_MS * s.features.length}ms linear forwards`, animationPlayState: hovered || userPaused ? "paused" : "running" }}
                />
              )}
            </span>
            <span className="flex gap-2 text-[13px] font-semibold">
              <span className={lit && idx === activeSlideIndex ? "text-ink" : "text-muted-2"}>{s.name}</span>
            </span>
          </button>
        ))}
      </div>
      <div className={`absolute bottom-5 right-12 hidden gap-2.5 transition-opacity xl:flex ${lit ? "opacity-100" : "opacity-30"}`}>
        <button onClick={() => setUserPaused((value) => !value)} aria-label={userPaused ? "Play carousel" : "Pause carousel"} className="grid h-11 w-11 place-items-center rounded-[10px] border border-line bg-surface transition-colors duration-150 hover:border-black/25">
          <span aria-hidden="true" className="text-base font-bold">{userPaused ? "▶" : "Ⅱ"}</span>
        </button>
        <button onClick={() => go(-1)} aria-label="Previous" className="grid h-11 w-11 place-items-center rounded-[10px] border border-line bg-surface transition-colors duration-150 hover:border-black/25">
          <Icon name="left" size={18} strokeWidth={2} />
        </button>
        <button onClick={() => go(1)} aria-label="Next" className="grid h-11 w-11 place-items-center rounded-[10px] border border-line bg-surface transition-colors duration-150 hover:border-black/25">
          <Icon name="right" size={18} strokeWidth={2} />
        </button>
      </div>
      <div className="absolute bottom-0 left-2 flex xl:hidden">
        {slides.map((s, idx) => (
          <button key={s.slug} onClick={() => show(idx)} aria-label={`Show ${s.name}`} aria-current={idx === activeSlideIndex} className="grid h-11 w-11 place-items-center">
            <span className="h-1 w-8 overflow-hidden rounded-full bg-black/15">
              <span
                className="block h-full origin-left rounded-full bg-ink transition-transform duration-[280ms] ease-[cubic-bezier(.2,.8,.2,1)]"
                style={{ transform: `scaleX(${idx === activeSlideIndex ? 1 : 0})` }}
              />
            </span>
          </button>
        ))}
      </div>
      <button onClick={() => setUserPaused((value) => !value)} aria-label={userPaused ? "Play carousel" : "Pause carousel"} className="absolute bottom-2 right-3 grid h-11 w-11 place-items-center rounded-lg border border-line bg-surface xl:hidden">
        <span aria-hidden="true" className="text-base font-bold">{userPaused ? "▶" : "Ⅱ"}</span>
      </button>

    </section>
  );
}
