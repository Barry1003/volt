"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  useCallback,
  useMemo,
} from "react";
import { Icon } from "@/components/icons";
import { FadeIn } from "./FadeIn";
import { RevealHeading } from "./RevealHeading";
import { naira, type Condition, type Kind } from "@/lib/data";

/* ---------- Types ---------- */

type FeaturedProduct = {
  slug: string;
  name: string;
  brand: string;
  price: number;
  old: number;
  image: string;
  condition: Condition;
  specs: string;
  kind?: Kind;
};

const conditionLabel: Record<Condition, string> = {
  NEW: "New",
  "UK USED": "UK used",
  REFURBISHED: "Refurbished",
};

/* ---------- Specification data for the anatomy section ---------- */

const DEVICE_SPECS: Record<
  string,
  { label: string; spec: string; benefit: string }[]
> = {
  "iphone-15-pro-max": [
    {
      label: "A17 Pro Chip",
      spec: "3nm process",
      benefit: "Peak performance for demanding apps and gaming",
    },
    {
      label: "48MP Camera",
      spec: "Triple-lens with 5x optical zoom",
      benefit: "Professional-grade photography",
    },
    {
      label: '6.7" Super Retina XDR',
      spec: "ProMotion 120Hz OLED",
      benefit: "Immersive always-on display",
    },
    {
      label: "Titanium Build",
      spec: "Grade 5 titanium",
      benefit: "Lightweight, premium construction",
    },
    {
      label: "Battery",
      spec: "4,422 mAh",
      benefit: "All-day battery life",
    },
  ],
  "macbook-air-m2": [
    {
      label: "Apple M2 Chip",
      spec: "8-core CPU, 10-core GPU",
      benefit: "Breakthrough performance and efficiency",
    },
    {
      label: '13.6" Liquid Retina',
      spec: "500 nits, P3 wide colour",
      benefit: "Stunning visual clarity",
    },
    {
      label: "Battery",
      spec: "Up to 18 hours",
      benefit: "All-day productivity on a single charge",
    },
    {
      label: "MagSafe Charging",
      spec: "Fast charge capable",
      benefit: "Safe magnetic connection",
    },
    {
      label: "Aluminium Body",
      spec: "100% recycled aluminium",
      benefit: "Premium unibody construction",
    },
  ],
  "galaxy-s24-ultra": [
    {
      label: "Snapdragon 8 Gen 3",
      spec: "4nm process",
      benefit: "Flagship performance with AI capabilities",
    },
    {
      label: "200MP Camera",
      spec: "Quad-lens with 100x Space Zoom",
      benefit: "Incredible detail and versatility",
    },
    {
      label: '6.8" Dynamic AMOLED 2X',
      spec: "120Hz, 2600 nits peak",
      benefit: "Vibrant display, visible in any light",
    },
    {
      label: "Titanium Frame",
      spec: "Armour Aluminium",
      benefit: "Durable, premium design",
    },
    {
      label: "S Pen",
      spec: "Built-in stylus",
      benefit: "Precision note-taking and creativity",
    },
  ],
  "dell-xps-13-plus": [
    {
      label: "Intel Core i7",
      spec: "13th Gen, 12 cores",
      benefit: "Powerful multitasking performance",
    },
    {
      label: '13.4" OLED Touch',
      spec: "3.5K resolution, 400 nits",
      benefit: "Vivid colours with touch control",
    },
    {
      label: "16GB RAM",
      spec: "LPDDR5 memory",
      benefit: "Smooth, lag-free workflows",
    },
    {
      label: "512GB SSD",
      spec: "PCIe Gen 4 NVMe",
      benefit: "Blazing-fast storage",
    },
    {
      label: "Zero-lattice Keyboard",
      spec: "Edge-to-edge design",
      benefit: "Modern, spacious typing experience",
    },
  ],
};

/* ---------- Hero Carousel ---------- */

function HeroCarousel({ products }: { products: FeaturedProduct[] }) {
  const [active, setActive] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval>>(undefined);
  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

  const count = products.length;

  const goTo = useCallback(
    (idx: number) => {
      setActive(((idx % count) + count) % count);
    },
    [count],
  );

  const next = useCallback(() => goTo(active + 1), [active, goTo]);
  const prev = useCallback(() => goTo(active - 1), [active, goTo]);

  useEffect(() => {
    if (isPaused || reducedMotion || count <= 1) return;
    timerRef.current = setInterval(next, 5500);
    return () => clearInterval(timerRef.current);
  }, [isPaused, next, reducedMotion, count]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") prev();
      else if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  if (!count) return null;
  const p = products[active];

  return (
    <section className="relative min-h-[100svh] overflow-hidden bg-[#050607]">
      {/* Ambient glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute left-1/2 top-1/3 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-action/[0.04] blur-[180px]" />
      </div>

      {/* Gradient overlays */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#050607] via-transparent to-[#050607]/60" />

      {/* Content */}
      <div className="relative mx-auto flex min-h-[100svh] max-w-[1400px] items-center px-5 pb-36 pt-32 md:h-[100svh] md:px-8 md:py-0">
        <div className="grid w-full grid-cols-1 items-center gap-4 md:grid-cols-2 md:gap-8">
          {/* Left — text */}
          <div className="relative z-10 flex flex-col gap-5 md:gap-8">
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-action" />
              <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-action">
                Technology. Recharged.
              </span>
            </div>

            <h1 className="font-display text-[36px] font-bold leading-[1.02] tracking-[-0.045em] text-white sm:text-[48px] md:text-[60px] lg:text-[72px]">
              Upgrade
              <br />
              smarter.
              <br />
              <span className="text-action">Save bigger.</span>
            </h1>

            {/* Product info — transitions with carousel */}
            <div
              key={p.slug}
              className="flex flex-col gap-4 animate-fade-up"
            >
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-white/[0.06] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white/50">
                  {p.brand}
                </span>
                <span className="rounded-full bg-action/10 px-3 py-1.5 text-[11px] font-bold text-action">
                  {conditionLabel[p.condition]}
                </span>
              </div>

              <h2 className="font-display text-[22px] font-bold text-white md:text-[28px]">
                {p.name}
              </h2>

              <p className="text-[13px] text-white/40">{p.specs}</p>

              <div className="flex items-baseline gap-3">
                <span className="num text-[28px] font-bold text-white">
                  {naira(p.price)}
                </span>
                {p.old > p.price && (
                  <span className="num text-[16px] text-white/30 line-through">
                    {naira(p.old)}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/shop"
                className="group inline-flex h-[52px] items-center gap-3 rounded-full bg-action px-7 text-[14px] font-bold text-on-action transition-all duration-300 hover:shadow-[0_8px_32px_rgba(200,245,66,0.25)] hover:-translate-y-0.5"
              >
                Shop now
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-on-action/10 transition-transform duration-300 group-hover:translate-x-0.5">
                  <Icon name="arrow" size={13} strokeWidth={2.5} />
                </span>
              </Link>
              <Link
                href="/about"
                className="inline-flex h-[52px] items-center gap-2 rounded-full border border-white/10 px-6 text-[14px] font-semibold text-white/70 transition-all duration-300 hover:bg-white/[0.04] hover:border-white/20 hover:text-white"
              >
                Our story
              </Link>
            </div>
          </div>

          {/* Right — product image */}
          <div className="relative flex items-center justify-center">
            <div
              key={`img-${p.slug}`}
              className="relative h-[88vw] w-[88vw] max-h-[380px] max-w-[380px] animate-fade-up sm:h-[440px] sm:w-[440px] sm:max-h-none sm:max-w-none md:h-[520px] md:w-[520px]"
            >
              {/* Glow behind product */}
              <div className="absolute inset-0 rounded-full bg-gradient-radial from-white/[0.03] to-transparent blur-2xl" />

              <Image
                src={p.image}
                alt={p.name}
                fill
                priority
                sizes="(max-width: 768px) 380px, 520px"
                className="object-contain drop-shadow-[0_30px_80px_rgba(0,0,0,0.6)] transition-all duration-700"
              />

              {/* Floating shadow */}
              <div className="absolute -bottom-6 left-1/2 h-4 w-3/4 -translate-x-1/2 rounded-full bg-black/40 blur-xl" />
            </div>
          </div>
        </div>
      </div>

      {/* Carousel controls */}
      <div className="absolute bottom-8 left-1/2 z-20 flex -translate-x-1/2 items-center gap-4">
        <button
          onClick={prev}
          aria-label="Previous product"
          className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-white/60 transition-all hover:bg-white/[0.08] hover:text-white"
        >
          <Icon name="arrow" size={14} className="rotate-180" />
        </button>

        {/* Slide indicators */}
        <div className="flex items-center gap-2">
          {products.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              aria-label={`Go to slide ${i + 1}`}
              className="group relative h-8 w-8 grid place-items-center"
            >
              <span
                className={`block h-1.5 rounded-full transition-all duration-500 ${
                  i === active
                    ? "w-6 bg-action"
                    : "w-1.5 bg-white/20 group-hover:bg-white/40"
                }`}
              />
              {i === active && !isPaused && (
                <span className="absolute bottom-0 left-1/2 h-0.5 w-6 -translate-x-1/2 overflow-hidden rounded-full bg-white/10">
                  <span
                    className="block h-full bg-action/50 rounded-full"
                    style={{
                      animation: "carousel-progress 5.5s linear forwards",
                    }}
                  />
                </span>
              )}
            </button>
          ))}
        </div>

        <button
          onClick={next}
          aria-label="Next product"
          className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-white/60 transition-all hover:bg-white/[0.08] hover:text-white"
        >
          <Icon name="arrow" size={14} />
        </button>

        <button
          onClick={() => setIsPaused(!isPaused)}
          aria-label={isPaused ? "Resume carousel" : "Pause carousel"}
          className="ml-2 grid h-8 w-8 place-items-center rounded-full text-white/30 transition-colors hover:text-white/60"
        >
          {isPaused ? (
            <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor">
              <path d="M0 0l12 7-12 7z" />
            </svg>
          ) : (
            <svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor">
              <rect width="3" height="14" rx="1" />
              <rect x="7" width="3" height="14" rx="1" />
            </svg>
          )}
        </button>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-28 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-3 md:bottom-8 md:right-8 md:left-auto md:flex md:translate-x-0">
        <span className="text-[9px] font-bold uppercase tracking-[0.3em] text-white/20">
          Scroll to explore
        </span>
        <div className="relative h-10 w-px overflow-hidden rounded-full">
          <span className="absolute inset-0 bg-white/10" />
          <span className="absolute left-0 w-full h-[40%] bg-action/50 rounded-full scroll-line-anim" />
        </div>
      </div>
    </section>
  );
}

/* ---------- Product Anatomy Scrollytelling ---------- */

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number) {
  if (edge1 === edge0) return x >= edge1 ? 1 : 0;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function MobileAnatomyStory({ devices }: { devices: FeaturedProduct[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState(0);
  const [cardEntered, setCardEntered] = useState(false);
  const activeIndex = Math.min(Math.floor(stage + 0.18), devices.length - 1);
  const device = devices[activeIndex];
  const deviceSpecs = device ? DEVICE_SPECS[device.slug] || [] : [];

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      if (!sectionRef.current || !window.matchMedia("(max-width: 1023px)").matches) return;
      const top = sectionRef.current.getBoundingClientRect().top;
      setStage(clamp(-top / window.innerHeight, 0, devices.length));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [devices.length]);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setCardEntered(true);
        observer.disconnect();
      }
    }, { threshold: 0.2 });
    observer.observe(card);
    return () => observer.disconnect();
  }, []);

  if (!device) return null;

  return (
    <section
      ref={sectionRef}
      className="relative bg-[#050607] text-white lg:hidden"
      style={{ height: `${(devices.length + 1) * 100}svh` }}
      aria-labelledby="anatomy-mobile-title"
      data-testid="mobile-anatomy-story"
      data-active-device={activeIndex}
    >
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden px-5 pb-5 pt-20">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_55%,rgba(200,245,66,0.055),transparent_62%)]" />
        <div className="relative mx-auto flex w-full max-w-[540px] flex-col gap-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="h-px w-6 bg-action/50" />
              <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-action/70">Product Anatomy</span>
            </div>
            <RevealHeading
              id="anatomy-mobile-title"
              text="Inside every device"
              className="mt-2 font-display text-[clamp(27px,7vw,38px)] font-bold leading-[1.05] tracking-[-0.045em]"
            />
          </div>

          <div ref={cardRef} className="relative h-[min(64svh,560px)] min-h-[350px] overflow-hidden rounded-[26px] border border-white/10 bg-[#101310] shadow-[0_30px_80px_rgba(0,0,0,0.35)]" data-testid="anatomy-card">
            <article key={`${device.slug}-${cardEntered}`} className="anatomy-stage-in absolute inset-0 flex flex-col bg-[#101310]">
                  <div className="relative h-[43%] shrink-0 overflow-hidden bg-[radial-gradient(circle_at_center,rgba(200,245,66,0.14),transparent_67%)]">
                    <span className="absolute left-4 top-4 z-10 text-[10px] font-bold tracking-[0.22em] text-white/35">
                      {String(activeIndex + 1).padStart(2, "0")} / {String(devices.length).padStart(2, "0")}
                    </span>
                    <Image
                      src={device.image}
                      alt={device.name}
                      fill
                      sizes="(max-width: 640px) calc(100vw - 42px), 540px"
                      className="anatomy-product-image object-contain p-3 drop-shadow-[0_18px_28px_rgba(0,0,0,0.5)]"
                    />
                  </div>
                  <div className="flex min-h-0 flex-1 flex-col px-5 pb-4 pt-3 sm:px-7">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-action/75">{device.brand}</span>
                    <h3 className="mt-1 font-display text-[19px] font-bold leading-tight sm:text-[23px]" aria-live="polite">{device.name}</h3>
                    <p className="mt-1 truncate text-[11px] text-white/45">{device.specs}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {deviceSpecs.slice(0, 2).map((spec) => (
                        <span key={spec.label} className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-medium text-white/65">
                          {spec.label}
                        </span>
                      ))}
                    </div>
                    <div className="mt-auto flex items-end justify-between gap-3 border-t border-white/10 pt-3">
                      <div>
                        <span className="flex items-center gap-1.5 text-[10px] font-semibold text-action/70"><Icon name="shield" size={11} /> Volt Lab Verified</span>
                        <span className="num mt-1 block text-[20px] font-bold leading-none text-action">{naira(device.price)}</span>
                      </div>
                      <Link href={`/product/${device.slug}`} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-action px-4 text-[12px] font-bold text-on-action">
                        View device <Icon name="arrow" size={12} />
                      </Link>
                    </div>
                  </div>
            </article>
          </div>

          <div className="flex items-center justify-between gap-4 text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">
            <span aria-live="polite">{activeIndex === devices.length - 1 ? "Keep scrolling to explore more" : "Swipe down for next device"}</span>
            <div className="flex shrink-0 gap-1.5" aria-label={`Device ${activeIndex + 1} of ${devices.length}`}>
              {devices.map((device, index) => (
                <span key={device.slug} className={`h-1 rounded-full transition-all duration-300 ${index === activeIndex ? "w-6 bg-action" : "w-2 bg-white/20"}`} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ProductAnatomySection({
  devices,
}: {
  devices: FeaturedProduct[];
}) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const frame = requestAnimationFrame(() => setScrollProgress(0.65 / Math.max(devices.length, 1)));
      return () => cancelAnimationFrame(frame);
    }
    if (!window.matchMedia("(min-width: 1024px)").matches) return;

    let ticking = false;
    const update = () => {
      if (!sectionRef.current) return;
      const rect = sectionRef.current.getBoundingClientRect();
      const h = window.innerHeight;
      const sectionH = sectionRef.current.offsetHeight;
      const denom = sectionH - h;
      const raw = denom > 0 ? clamp(-rect.top / denom, 0, 1) : 0;
      setScrollProgress(raw);
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [devices.length]);

  const deviceCount = devices.length;

  const getDeviceState = useCallback(
    (progress: number) => {
      const phase = progress * deviceCount;
      const deviceIndex = Math.min(
        Math.floor(phase),
        deviceCount - 1,
      );
      const localPhase = phase - deviceIndex;

      return {
        deviceIndex,
        enterProgress: smoothstep(0, 0.2, localPhase),
        labelProgress: smoothstep(0.25, 0.6, localPhase),
        exitProgress: smoothstep(0.8, 1.0, localPhase),
      };
    },
    [deviceCount],
  );

  const state = useMemo(
    () => getDeviceState(scrollProgress),
    [scrollProgress, getDeviceState],
  );

  const activeDevice = devices[state.deviceIndex];
  const specs = activeDevice ? DEVICE_SPECS[activeDevice.slug] : [];

  const scrollHeightVh = Math.max(300, deviceCount * 180);

  const imageScale = 1 + state.enterProgress * 0.15 - state.exitProgress * 0.3;
  const imageRotY = state.enterProgress * 8 - state.exitProgress * 12;
  const imageOpacity = state.enterProgress * (1 - state.exitProgress);

  if (!deviceCount) return null;

  return (
    <>
      <MobileAnatomyStory devices={devices} />
      <div
      ref={sectionRef}
      className="relative hidden bg-[#050607] lg:block"
      style={{ height: `${scrollHeightVh}vh` }}
    >
      {/* Pinned viewport */}
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {/* Ambient glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-action/[0.03] blur-[160px]" />
        </div>

        <div className="relative mx-auto flex h-full max-w-[1400px] items-center px-5 md:px-8">
          {/* Section title — only visible at start */}
          <div
            className="absolute top-8 left-5 md:left-8 z-10 transition-all duration-700"
            style={{
              opacity: scrollProgress < 0.04 ? 1 : 0,
              transform: `translateY(${scrollProgress > 0.04 ? -20 : 0}px)`,
            }}
          >
            <div className="flex items-center gap-3">
              <span className="h-px w-6 bg-action/40" />
              <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-action/50">
                Product Anatomy
              </span>
            </div>
            <RevealHeading text="Inside every device" className="mt-3 font-display text-[28px] font-bold tracking-[-0.04em] text-white/90 md:text-[40px]" />
            <p className="mt-2 max-w-[360px] text-[14px] leading-relaxed text-white/35">
              Scroll to explore the components that make each device exceptional.
              Every unit tested in our lab.
            </p>
          </div>

          {/* Main content — product image center, info left, specs right */}
          <div className="grid w-full grid-cols-1 items-center gap-6 md:grid-cols-[1fr_1.2fr_1fr]">
            {/* Left — device info */}
            {activeDevice && (
              <div
                className="flex flex-col gap-3 transition-all duration-500 order-2 md:order-1"
                style={{ opacity: imageOpacity }}
              >
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-action/60">
                  {activeDevice.brand}
                </span>
                <h3 className="font-display text-[24px] font-bold text-white md:text-[32px] leading-tight">
                  {activeDevice.name}
                </h3>
                <p className="text-[13px] text-white/40">
                  {activeDevice.specs}
                </p>
                <span className="num text-[22px] font-bold text-action">
                  {naira(activeDevice.price)}
                </span>

                <div
                  className="mt-3 flex items-center gap-2 rounded-full bg-action/10 border border-action/20 px-4 py-2 w-fit transition-all duration-500"
                  style={{ opacity: state.labelProgress }}
                >
                  <Icon name="shield" size={14} className="text-action" />
                  <span className="text-[11px] font-bold text-action">
                    Volt Lab Verified
                  </span>
                </div>
              </div>
            )}

            {/* Center — product image with 3D perspective transforms */}
            <div
              className="relative order-1 flex h-[min(40vw,440px)] items-center justify-center md:order-2"
              style={{ perspective: "1200px" }}
            >
              {devices.map((d, i) => {
                const isActive = i === state.deviceIndex;
                return (
                  <div
                    key={d.slug}
                    className="absolute inset-0 flex items-center justify-center transition-all duration-700"
                    style={{
                      opacity: isActive ? imageOpacity : 0,
                      transform: isActive
                        ? `scale(${imageScale}) rotateY(${imageRotY}deg)`
                        : i < state.deviceIndex
                          ? "scale(0.7) rotateY(-30deg) translateX(-40%)"
                          : "scale(0.7) rotateY(30deg) translateX(40%)",
                      transformStyle: "preserve-3d",
                      pointerEvents: isActive ? "auto" : "none",
                    }}
                  >
                    <div className="relative aspect-square w-full max-w-[440px]">
                      {/* Glow behind product */}
                      <div
                        className="absolute inset-[-20%] rounded-full blur-[80px] transition-opacity duration-700"
                        style={{
                          background: "radial-gradient(circle, rgba(200,245,66,0.06) 0%, transparent 70%)",
                          opacity: isActive ? state.labelProgress : 0,
                        }}
                      />
                      <Image
                        src={d.image}
                        alt={d.name}
                        fill
                        sizes="(max-width: 768px) 320px, 440px"
                        className="object-contain drop-shadow-[0_20px_60px_rgba(0,0,0,0.5)]"
                      />
                      {/* Shadow on ground */}
                      <div className="absolute -bottom-8 left-1/2 h-4 w-2/3 -translate-x-1/2 rounded-full bg-black/30 blur-xl" />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right — specification labels */}
            <div
              className="flex flex-col gap-4 max-w-[300px] order-3 transition-all duration-600"
              style={{
                opacity: state.labelProgress * (1 - state.exitProgress),
                transform: `translateX(${(1 - state.labelProgress) * 30}px)`,
              }}
            >
              {(specs || []).map((s, i) => {
                const delay = i * 0.1;
                const itemProgress = clamp(
                  (state.labelProgress - delay) / (1 - delay),
                  0,
                  1,
                );
                return (
                  <div
                    key={s.label}
                    className="flex items-start gap-3 transition-all duration-500"
                    style={{
                      opacity: itemProgress,
                      transform: `translateX(${(1 - itemProgress) * 16}px)`,
                    }}
                  >
                    <div className="mt-2 flex items-center gap-2 shrink-0">
                      <span className="h-1.5 w-1.5 rounded-full bg-action" />
                      <span
                        className="h-px bg-action/30"
                        style={{ width: `${itemProgress * 28}px` }}
                      />
                    </div>
                    <div>
                      <span className="text-[12px] font-bold text-white/90">
                        {s.label}
                      </span>
                      <span className="ml-2 text-[11px] text-action/60">
                        {s.spec}
                      </span>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-white/35">
                        {s.benefit}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Progress indicator */}
          <div className="absolute right-5 md:right-8 top-8 flex flex-col gap-2">
            {devices.map((d, i) => (
              <div key={d.slug} className="flex items-center gap-2">
                <span
                  className={`block h-6 w-0.5 rounded-full transition-all duration-500 ${
                    i === state.deviceIndex
                      ? "bg-action"
                      : i < state.deviceIndex
                        ? "bg-white/20"
                        : "bg-white/[0.08]"
                  }`}
                />
                <span
                  className={`text-[10px] font-bold transition-all duration-300 ${
                    i === state.deviceIndex
                      ? "text-white/60"
                      : "text-white/15"
                  }`}
                >
                  {d.name}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom gradient */}
        <div
          className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-ground to-transparent pointer-events-none"
          style={{
            opacity: scrollProgress > 0.95 ? (scrollProgress - 0.95) * 20 : 0,
          }}
        />
      </div>
    </div>
    </>
  );
}

/* ---------- CTA Section ---------- */

function CtaSection() {
  return (
    <section className="bg-ground py-20 md:py-28">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <FadeIn>
          <div className="relative overflow-hidden rounded-[28px] bg-ink px-6 py-16 text-center md:px-12 md:py-24">
            <div className="absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-action/8 blur-[150px]" />
            <div className="absolute left-[30%] top-[20%] h-[200px] w-[200px] rounded-full bg-action/5 blur-[80px]" />
            <div className="absolute right-[25%] bottom-[15%] h-[250px] w-[250px] rounded-full bg-action/6 blur-[100px]" />

            <div className="relative flex flex-col items-center gap-6">
              <span className="grid h-14 w-14 place-items-center rounded-[14px] bg-action text-on-action">
                <Icon name="bolt" size={24} />
              </span>
              <RevealHeading text="Ready to upgrade?" className="font-display text-[28px] font-bold tracking-[-0.04em] text-white md:text-[44px] leading-[1.1]" />
              <p className="max-w-[420px] text-[16px] leading-relaxed text-white/50">
                Browse phones and laptops tested in our lab, or book a repair
                for your current device.
              </p>
              <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                <Link
                  href="/shop"
                  className="group inline-flex h-[56px] items-center gap-3 rounded-full bg-action px-9 text-[15px] font-bold text-on-action transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_8px_32px_rgba(200,245,66,0.3)]"
                >
                  Explore the store
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-on-action/10 transition-transform duration-300 group-hover:translate-x-0.5">
                    <Icon name="arrow" size={14} strokeWidth={2.5} />
                  </span>
                </Link>
                <Link
                  href="/repairs"
                  className="inline-flex h-[56px] items-center gap-2 rounded-full border border-white/15 px-8 text-[15px] font-bold text-white transition-all duration-300 hover:bg-white/[0.06] hover:border-white/25"
                >
                  Book a repair
                </Link>
              </div>
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}

/* ---------- Trust Strip ---------- */

const TRUST = [
  {
    icon: "lab" as const,
    num: "40+",
    label: "Point test",
    desc: "Every device checked",
  },
  {
    icon: "shield" as const,
    num: "6mo",
    label: "Warranty",
    desc: "On UK used devices",
  },
  {
    icon: "truck" as const,
    num: "Same",
    label: "Day delivery",
    desc: "Order before 2pm",
  },
  {
    icon: "wrench" as const,
    num: "24hr",
    label: "Repairs",
    desc: "Most fixes done",
  },
];

function TrustStrip() {
  return (
    <section className="relative z-10 bg-ground">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <div className="-mt-1 grid grid-cols-2 gap-4 py-16 md:grid-cols-4 md:gap-6 md:py-20">
          {TRUST.map((t, idx) => (
            <FadeIn key={t.label} delay={idx * 60}>
              <div className="flex items-start gap-4">
                <span className="mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-[12px] bg-action/10 text-ink">
                  <Icon name={t.icon} size={20} />
                </span>
                <div className="flex flex-col">
                  <span className="font-display text-[26px] font-bold tracking-[-0.03em] leading-none md:text-[32px]">
                    {t.num}
                  </span>
                  <span className="text-[13px] font-bold text-ink mt-0.5">
                    {t.label}
                  </span>
                  <span className="text-[12px] text-muted mt-0.5">
                    {t.desc}
                  </span>
                </div>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Services Section ---------- */

function ServicesSection() {
  return (
    <section className="bg-ink py-20 md:py-28 overflow-hidden">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <FadeIn>
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="flex items-center gap-3">
                <span className="h-px w-6 bg-white/20" />
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/35">
                  Services
                </span>
              </div>
              <RevealHeading text="More than a store" className="mt-3 font-display text-[32px] font-bold tracking-[-0.04em] leading-[1.1] text-white md:text-[44px]" />
            </div>
            <Link
              href="/services"
              className="group flex items-center gap-2 text-[14px] font-bold text-white/60 transition-colors hover:text-white"
            >
              All services
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/10 transition-all duration-200 group-hover:bg-action group-hover:text-on-action">
                <Icon name="arrow" size={12} strokeWidth={2.5} />
              </span>
            </Link>
          </div>
        </FadeIn>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
          {[
            {
              icon: "wrench" as const,
              title: "Repairs",
              desc: "Screen replacements, battery swaps, water damage recovery. Most devices fixed same day.",
              href: "/repairs",
              cta: "Book a repair",
            },
            {
              icon: "lab" as const,
              title: "Lab testing",
              desc: "Every device runs through our 40-point checklist. Battery health, screen, cameras, sensors — all verified.",
              href: "/services",
              cta: "How we test",
            },
            {
              icon: "shield" as const,
              title: "Warranty",
              desc: "6 months on used devices, 1 year on new. If it fails our test within warranty, we replace it.",
              href: "/services",
              cta: "Learn more",
            },
          ].map((s, idx) => (
            <FadeIn key={s.title} delay={idx * 100}>
              <Link
                href={s.href}
                className="group flex flex-col gap-5 rounded-[20px] border border-white/[0.06] bg-white/[0.03] p-6 transition-all duration-500 hover:bg-white/[0.07] hover:-translate-y-1"
              >
                <span className="grid h-12 w-12 place-items-center rounded-full bg-action/15 text-action">
                  <Icon name={s.icon} size={20} />
                </span>
                <h3 className="text-[18px] font-bold text-white">
                  {s.title}
                </h3>
                <p className="text-[14px] leading-relaxed text-white/45">
                  {s.desc}
                </p>
                <span className="mt-auto flex items-center gap-2 text-[13px] font-bold text-action transition-all duration-300 group-hover:gap-3">
                  {s.cta} <Icon name="arrow" size={14} strokeWidth={2} />
                </span>
              </Link>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Main export ---------- */

export function HomeClient({
  featured,
}: {
  featured: FeaturedProduct[];
}) {
  const anatomyDevices = featured.slice(0, 4);

  return (
    <main className="flex flex-col">
      <HeroCarousel products={featured.length ? featured : []} />
      <ProductAnatomySection devices={anatomyDevices} />
      <TrustStrip />
      <ServicesSection />
      <CtaSection />
    </main>
  );
}
