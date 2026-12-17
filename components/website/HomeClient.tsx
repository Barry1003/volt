"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { FadeIn } from "./FadeIn";
import { naira, type Condition } from "@/lib/data";

type FeaturedProduct = {
  slug: string;
  name: string;
  brand: string;
  price: number;
  old: number;
  image: string;
  condition: Condition;
  specs: string;
};

type MiniProduct = {
  slug: string;
  name: string;
  price: number;
  image: string;
};

const conditionLabel: Record<Condition, string> = {
  NEW: "New",
  "UK USED": "UK used",
  REFURBISHED: "Refurbished",
};

const TRUST = [
  { icon: "lab" as const, num: "40+", label: "Point test", desc: "Every device checked" },
  { icon: "shield" as const, num: "6mo", label: "Warranty", desc: "On UK used devices" },
  { icon: "truck" as const, num: "Same", label: "Day delivery", desc: "Order before 2pm" },
  { icon: "wrench" as const, num: "24hr", label: "Repairs", desc: "Most fixes done" },
];

function useHeroScroll(ref: React.RefObject<HTMLElement | null>) {
  const [p, setP] = useState(0);

  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mql.matches) return;

    let ticking = false;
    const update = () => {
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const h = window.innerHeight;
      const raw = Math.max(0, Math.min(1, -rect.top / h));
      setP(raw);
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
  }, [ref]);

  return p;
}

export function HomeClient({
  featured,
  phones,
  laptops,
}: {
  featured: FeaturedProduct[];
  phones: MiniProduct[];
  laptops: MiniProduct[];
}) {
  return (
    <main className="flex flex-col">
      <HeroSection products={featured} />
      <DeviceStory products={featured} />
      <TrustStrip />
      <FeaturedSection products={featured} />
      <CategoryShowcase phones={phones} laptops={laptops} />
      <ServicesSection />
      <CtaSection />
    </main>
  );
}

function HeroSection({ products }: { products: FeaturedProduct[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || products.length < 2) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = window.setInterval(() => { if (!media.matches && !document.hidden) setIndex(i => (i + 1) % products.length); }, 5500);
    return () => window.clearInterval(timer);
  }, [paused, products.length]);
  const product = products[index % Math.max(1, products.length)];
  const move = (delta: number) => setIndex(i => (i + delta + products.length) % Math.max(1, products.length));
  const wrapRef = useRef<HTMLElement>(null);
  const p = useHeroScroll(wrapRef);
  return (
    <section ref={wrapRef} className="relative isolate overflow-hidden bg-[#101214] text-white">
      <div className="mx-auto grid min-h-[680px] max-w-[1440px] items-center gap-8 px-6 py-14 md:grid-cols-[0.85fr_1.15fr] md:px-12 lg:min-h-[760px] lg:px-20">
        <div className="relative z-10 flex flex-col items-start gap-6">
          <span className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.22em] text-action"><span className="h-px w-9 bg-action" /> Volt / Devices</span>
          <h1 className="text-[clamp(3.4rem,7vw,7.5rem)] font-bold leading-[0.92] tracking-[-0.075em]">Technology.<br/><span className="text-action">Recharged.</span></h1>
          <p className="max-w-[380px] text-base leading-relaxed text-white/75 md:text-lg">Discover new and UK used devices, inspected for quality. Find your next upgrade with Volt.</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/shop" className="inline-flex items-center gap-3 rounded-md bg-action px-7 py-4 font-bold text-on-action">Explore devices <Icon name="arrow" size={18}/></Link>
            <Link href="/about" className="inline-flex items-center rounded-md border border-white/40 px-7 py-4 font-bold text-white">Meet Volt</Link>
          </div>
        </div>
        {product && <div className="relative flex min-w-0 flex-col" onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)} onFocusCapture={()=>setPaused(true)} onBlurCapture={e=>{if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);}}>
          <div className="relative aspect-[5/4] overflow-hidden bg-transparent">
            <span aria-hidden="true" className="absolute left-5 top-4 text-[10px] font-semibold tracking-[0.2em] text-white/60">{String(index + 1).padStart(2, "0")} / FEATURED DEVICE</span>
            <div key={product.slug} className="absolute inset-[8%] volt-hero-enter motion-reduce:!transform-none" style={{transform: `translateY(${p * -32}px) scale(${1 + p * 0.08})`}}>
              <Image src={product.image} alt={product.name} fill priority sizes="(min-width: 768px) 55vw, 90vw" className="object-contain drop-shadow-[0_24px_32px_rgba(0,0,0,0.45)]"/>
            </div>
            <span aria-hidden="true" className="absolute bottom-5 right-5 text-[10px] tracking-[0.18em] text-white/60">VOLT / SELECT</span>
          </div>
          {products.length > 1 && <div className="flex items-center justify-between gap-4 py-2" aria-label="Featured device carousel"><div className="flex gap-2">{products.map((item,i)=><button key={item.slug} type="button" aria-label={`Show ${item.name}`} aria-pressed={i===index} onClick={()=>{setIndex(i);setPaused(true);}} className={`h-8 w-8 rounded-full border text-xs ${i===index ? "border-action text-action" : "border-white/30 text-white/70"}`}>{i+1}</button>)}</div><div className="flex gap-2"><button type="button" aria-label={paused ? "Play carousel" : "Pause carousel"} onClick={()=>setPaused(v=>!v)} className="h-10 w-10 rounded-full border border-white/30">{paused ? "▶" : "Ⅱ"}</button><button type="button" aria-label="Previous device" onClick={()=>move(-1)} className="h-10 w-10 rounded-full border border-white/30">←</button><button type="button" aria-label="Next device" onClick={()=>move(1)} className="h-10 w-10 rounded-full border border-white/30">→</button></div></div>}
          <Link href={`/product/${product.slug}`} className="flex items-center justify-between gap-4 border-b border-white/20 py-5">
            <div><p className="text-xs uppercase tracking-widest text-white/60">{product.brand}</p><p className="mt-1 text-xl font-semibold">{product.name}</p><p className="num mt-1 text-action">{naira(product.price)}</p></div>
            <Icon name="arrow" size={24}/>
          </Link>
        </div>}
      </div>
    </section>
  );
}

// A reversible scroll sequence using catalogue photography, not simulated internal parts.
function DeviceStory({ products }: { products: FeaturedProduct[] }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce), (max-width: 767px)");
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const p = media.matches ? 0 : Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height - window.innerHeight)));
      const smooth = (v: number) => { const t = Math.max(0, Math.min(1, v)); return t*t*(3-2*t); };
      const spread = smooth(p / 0.38) * (1 - smooth((p - 0.48) / 0.18));
      el.style.setProperty("--spread", String(spread));
      el.style.setProperty("--progress", String(p));
      const quality = smooth((p - 0.58) / 0.16);
      el.style.setProperty("--quality", String(quality));
      el.style.setProperty("--quality-visibility", quality > 0 ? "visible" : "hidden");
      el.style.setProperty("--collection-visibility", quality >= 1 ? "hidden" : "visible");
      el.style.setProperty("--collection-pointer", quality > 0.5 ? "none" : "auto");
      el.style.setProperty("--labels", String(smooth((p - 0.18) / 0.18) * (1-smooth((p-0.48)/0.18))));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, {passive:true});
    window.addEventListener("resize", schedule);
    media.addEventListener("change", schedule);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); media.removeEventListener("change", schedule); };
  }, []);
  if (!products.length) return null;
  return (
    <section ref={ref} className="volt-story bg-[#101214] text-white" aria-labelledby="volt-story-title">
      <div className="volt-story-stage">
        <div className="volt-story-copy">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-action">02 / The collection</p>
          <h2 id="volt-story-title" className="mt-4 text-[clamp(2.5rem,5vw,5rem)] font-bold leading-[0.95] tracking-[-0.06em]">Look closer.<br/>Choose better.</h2>
          <p className="mt-4 max-w-sm text-base leading-relaxed text-white/75">Explore the details, specifications and condition of your next device.</p>
          <Link href="/shop" className="mt-6 inline-flex items-center gap-3 border-b border-action pb-2 font-bold text-action">Discover the collection <Icon name="arrow" size={18}/></Link>
        </div>
        <div className="volt-story-visual">
          {products.slice(0,4).map((product,i)=>(
            <Link key={product.slug} href={`/product/${product.slug}`} className={`volt-story-device volt-story-device-${i}`}>
              <div className="volt-story-photo"><Image src={product.image} alt={product.name} fill sizes="(min-width: 768px) 35vw, 45vw" className="object-contain"/></div>
              <div className="volt-story-label"><span className="text-[10px] uppercase tracking-widest text-action">0{i+1} / {conditionLabel[product.condition]}</span><span className="block font-bold">{product.name}</span><span className="block text-xs text-white/70">{product.specs}</span></div>
            </Link>
          ))}
        </div>
        <div className="volt-story-quality"><p className="text-xs font-bold uppercase tracking-[0.24em] text-action">03 / Why buy Volt</p><h3 className="mt-3 text-3xl font-bold tracking-tight md:text-5xl">Quality you can compare.</h3><div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">{products.slice(0,4).map(product=><Link key={product.slug} href={`/product/${product.slug}`} className="flex items-center gap-4 border-b border-white/20 pb-4"><div className="relative h-24 w-24 shrink-0"><Image src={product.image} alt="" fill sizes="96px" className="object-contain"/></div><div><p className="text-xs uppercase tracking-widest text-action">{conditionLabel[product.condition]}</p><p className="font-bold">{product.name}</p><p className="text-sm text-white/75">{product.specs}</p><p className="mt-1 font-bold">{naira(product.price)}</p></div></Link>)}</div><p className="mt-6 text-sm text-white/75">Compare specifications, condition and price before you choose. Explore each device for its full details.</p><Link href="/shop" className="mt-4 inline-block border-b border-action pb-1 font-bold text-action">Shop the collection →</Link></div>
        <div className="volt-story-progress" aria-hidden="true"><span/></div>
      </div>
    </section>
  );
}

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
                  <span className="text-[13px] font-bold text-ink mt-0.5">{t.label}</span>
                  <span className="text-[12px] text-muted mt-0.5">{t.desc}</span>
                </div>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}

function FeaturedSection({ products }: { products: FeaturedProduct[] }) {
  if (!products.length) return null;
  return (
    <section className="bg-surface py-20 md:py-28">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <FadeIn>
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="flex items-center gap-3">
                <span className="h-px w-6 bg-ink/20" />
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted-2">Featured</span>
              </div>
              <h2 className="mt-3 font-display text-[32px] font-bold tracking-[-0.04em] leading-[1.1] md:text-[44px]">
                What&apos;s trending
              </h2>
            </div>
            <Link
              href="/shop"
              className="group flex items-center gap-2 text-[14px] font-bold text-ink transition-colors hover:text-accent"
            >
              View all
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-ink/[0.06] transition-all duration-200 group-hover:bg-ink group-hover:text-white">
                <Icon name="arrow" size={12} strokeWidth={2.5} />
              </span>
            </Link>
          </div>
        </FadeIn>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((p, idx) => (
            <FadeIn key={p.slug} delay={idx * 80}>
              <Link
                href={`/product/${p.slug}`}
                className="group flex flex-col overflow-hidden rounded-none border-b border-line bg-ground/50 transition-all duration-500 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-black/[0.06]"
              >
                <div className="relative aspect-square overflow-hidden p-6">
                  <Image
                    src={p.image}
                    alt={p.name}
                    fill
                    sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 25vw"
                    className="object-contain p-4 transition-transform duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-110"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-ink/[0.06] px-2.5 py-1 text-[11px] font-bold text-muted">
                    {conditionLabel[p.condition]}
                  </span>
                  {p.old > p.price && (
                    <span className="absolute right-3 top-3 rounded-full bg-action px-2.5 py-1 text-[11px] font-bold text-on-action">
                      Save {naira(p.old - p.price)}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1.5 border-t border-line/50 p-4">
                  <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted-2">{p.brand}</span>
                  <span className="text-[15px] font-bold leading-snug">{p.name}</span>
                  <span className="text-[12px] text-muted">{p.specs}</span>
                  <span className="mt-1.5 flex items-baseline gap-2">
                    <span className="num text-[18px] font-bold">{naira(p.price)}</span>
                    {p.old > p.price && (
                      <span className="num text-[13px] text-faint line-through">{naira(p.old)}</span>
                    )}
                  </span>
                </div>
              </Link>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}

function CategoryShowcase({ phones, laptops }: { phones: MiniProduct[]; laptops: MiniProduct[] }) {
  if (!phones.length && !laptops.length) return null;
  return (
    <section className="bg-ground py-20 md:py-28">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        {phones.length > 0 && (
          <FadeIn>
            <div className="flex flex-col gap-10 md:flex-row md:items-center md:gap-16">
              <div className="flex flex-col gap-4 md:w-[380px] md:shrink-0">
                <div className="flex items-center gap-3">
                  <span className="h-px w-6 bg-ink/20" />
                  <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted-2">Phones</span>
                </div>
                <h2 className="font-display text-[28px] font-bold tracking-[-0.04em] leading-[1.1] md:text-[38px]">
                  The phone you want, at the price you need
                </h2>
                <p className="text-[15px] leading-relaxed text-muted">
                  iPhone, Samsung, Pixel — new and UK used, all with battery health checked and warranty.
                </p>
                <Link
                  href="/shop?cat=phones"
                  className="group mt-2 inline-flex w-fit items-center gap-2.5 rounded-[6px] bg-ink px-6 py-3 text-[13px] font-bold text-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
                >
                  Browse phones
                  <Icon name="arrow" size={14} strokeWidth={2} className="transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>
              <div className="flex flex-1 gap-4 overflow-x-auto no-scrollbar md:gap-5">
                {phones.map((p) => (
                  <Link
                    key={p.slug}
                    href={`/product/${p.slug}`}
                    className="group flex w-[200px] shrink-0 flex-col overflow-hidden rounded-none border-b border-line bg-surface transition-all duration-500 hover:-translate-y-1.5 hover:shadow-lg md:w-auto md:flex-1"
                  >
                    <div className="relative aspect-square overflow-hidden p-4">
                      <Image src={p.image} alt={p.name} fill sizes="200px" className="object-contain p-2 transition-transform duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-110" />
                    </div>
                    <div className="flex flex-col gap-1 border-t border-line/50 p-3.5">
                      <span className="text-[14px] font-bold line-clamp-2">{p.name}</span>
                      <span className="num text-[15px] font-bold text-ink">{naira(p.price)}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </FadeIn>
        )}

        {laptops.length > 0 && (
          <FadeIn className="mt-20 md:mt-28">
            <div className="flex flex-col gap-10 md:flex-row-reverse md:items-center md:gap-16">
              <div className="flex flex-col gap-4 md:w-[380px] md:shrink-0">
                <div className="flex items-center gap-3">
                  <span className="h-px w-6 bg-ink/20" />
                  <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted-2">Laptops</span>
                </div>
                <h2 className="font-display text-[28px] font-bold tracking-[-0.04em] leading-[1.1] md:text-[38px]">
                  Work, create, game — without the markup
                </h2>
                <p className="text-[15px] leading-relaxed text-muted">
                  MacBook, Dell, HP — refurbished and new. Keyboard, trackpad, battery all tested.
                </p>
                <Link
                  href="/shop?cat=laptops"
                  className="group mt-2 inline-flex w-fit items-center gap-2.5 rounded-[6px] bg-ink px-6 py-3 text-[13px] font-bold text-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
                >
                  Browse laptops
                  <Icon name="arrow" size={14} strokeWidth={2} className="transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>
              <div className="flex flex-1 gap-4 overflow-x-auto no-scrollbar md:gap-5">
                {laptops.map((p) => (
                  <Link
                    key={p.slug}
                    href={`/product/${p.slug}`}
                    className="group flex w-[200px] shrink-0 flex-col overflow-hidden rounded-none border-b border-line bg-surface transition-all duration-500 hover:-translate-y-1.5 hover:shadow-lg md:w-auto md:flex-1"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden p-4">
                      <Image src={p.image} alt={p.name} fill sizes="200px" className="object-contain p-2 transition-transform duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-110" />
                    </div>
                    <div className="flex flex-col gap-1 border-t border-line/50 p-3.5">
                      <span className="text-[14px] font-bold line-clamp-2">{p.name}</span>
                      <span className="num text-[15px] font-bold text-ink">{naira(p.price)}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </FadeIn>
        )}
      </div>
    </section>
  );
}

function ServicesSection() {
  return (
    <section className="bg-ink py-20 md:py-28 overflow-hidden">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <FadeIn>
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="flex items-center gap-3">
                <span className="h-px w-6 bg-white/20" />
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/35">Services</span>
              </div>
              <h2 className="mt-3 font-display text-[32px] font-bold tracking-[-0.04em] leading-[1.1] text-white md:text-[44px]">
                More than a store
              </h2>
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
              image: "/products/cracked-phone.webp",
            },
            {
              icon: "lab" as const,
              title: "Lab testing",
              desc: "Every device runs through our 40-point checklist. Battery health, screen, cameras, sensors — all verified.",
              href: "/services",
              cta: "How we test",
              image: "/products/macbook-pro-14-m3.webp",
            },
            {
              icon: "shield" as const,
              title: "Warranty",
              desc: "6 months on used devices, 1 year on new. If it fails our test within warranty, we replace it.",
              href: "/services",
              cta: "Learn more",
              image: "/products/iphone-15-pro-max.webp",
            },
          ].map((s, idx) => (
            <FadeIn key={s.title} delay={idx * 100}>
              <Link
                href={s.href}
                className="group flex flex-col overflow-hidden rounded-none border-b border-white/20 bg-white/[0.03] transition-all duration-500 hover:bg-white/[0.07] hover:-translate-y-1"
              >
                <div className="relative h-[200px] overflow-hidden">
                  <Image
                    src={s.image}
                    alt=""
                    fill
                    sizes="(max-width: 768px) 90vw, 33vw"
                    className="object-contain p-8 transition-transform duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent" />
                </div>
                <div className="flex flex-col gap-3 p-6">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-action/15 text-action">
                    <Icon name={s.icon} size={18} />
                  </span>
                  <h3 className="text-[18px] font-bold text-white">{s.title}</h3>
                  <p className="text-[14px] leading-relaxed text-white/45">{s.desc}</p>
                  <span className="mt-1 flex items-center gap-2 text-[13px] font-bold text-action transition-all duration-300 group-hover:gap-3">
                    {s.cta} <Icon name="arrow" size={14} strokeWidth={2} />
                  </span>
                </div>
              </Link>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}

function CtaSection() {
  return (
    <section className="bg-ground py-20 md:py-28">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <FadeIn>
          <div className="relative overflow-hidden rounded-[28px] bg-ink px-6 py-16 text-center md:px-12 md:py-24">
            {/* Animated glow orbs */}
            <div className="absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-action/8 blur-[150px]" />
            <div className="absolute left-[30%] top-[20%] h-[200px] w-[200px] rounded-full bg-action/5 blur-[80px]" />
            <div className="absolute right-[25%] bottom-[15%] h-[250px] w-[250px] rounded-full bg-action/6 blur-[100px]" />

            <div className="relative flex flex-col items-center gap-6">
              <span className="grid h-14 w-14 place-items-center rounded-[14px] bg-action text-on-action">
                <Icon name="bolt" size={24} />
              </span>
              <h2 className="font-display text-[28px] font-bold tracking-[-0.04em] text-white md:text-[44px] leading-[1.1]">
                Ready to upgrade?
              </h2>
              <p className="max-w-[420px] text-[16px] leading-relaxed text-white/50">
                Browse phones and laptops tested in our lab, or book a repair for your current device.
              </p>
              <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                <Link
                  href="/shop"
                  className="group inline-flex h-[56px] items-center gap-3 rounded-full bg-action px-9 text-[15px] font-bold text-on-action transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_8px_32px_rgba(200,245,66,0.3)]"
                >
                  Shop now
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
