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

const HERO_IMAGES = [
  {
    src: "/products/iphone-15-pro-max.webp",
    alt: "iPhone 15 Pro Max",
    style: { right: "8%", top: "18%", width: "18%", height: "52%" },
    dx: 180, dy: -120, rot: 15, scale: 1.4,
  },
  {
    src: "/products/galaxy-s24-ultra.webp",
    alt: "Galaxy S24 Ultra",
    style: { right: "28%", top: "22%", width: "16%", height: "48%" },
    dx: -100, dy: -160, rot: -12, scale: 1.3,
  },
  {
    src: "/products/macbook-air-m2.webp",
    alt: "MacBook Air M2",
    style: { right: "5%", bottom: "10%", width: "32%", height: "30%" },
    dx: 220, dy: 180, rot: 8, scale: 1.5,
  },
  {
    src: "/products/pixel-8-pro.webp",
    alt: "Pixel 8 Pro",
    style: { right: "38%", bottom: "15%", width: "14%", height: "35%" },
    dx: -150, dy: 200, rot: -18, scale: 1.2,
  },
];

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
      <HeroSection />
      <TrustStrip />
      <FeaturedSection products={featured} />
      <CategoryShowcase phones={phones} laptops={laptops} />
      <ServicesSection />
      <CtaSection />
    </main>
  );
}

function HeroSection() {
  const wrapRef = useRef<HTMLElement>(null);
  const p = useHeroScroll(wrapRef);

  const ease = p * p;
  const textOpacity = Math.max(0, 1 - p * 2.2);
  const textY = -ease * 100;
  const bgScale = 1 + ease * 0.15;
  const overlayOpacity = p * 0.8;
  const scrollIndicatorOpacity = Math.max(0, 1 - p * 5);

  return (
    <section ref={wrapRef} className="relative h-[200vh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden bg-ink">
        {/* Ambient glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(ellipse 70% 50% at 60% 45%, rgba(200,245,66,${0.07 * (1 - p)}) 0%, transparent 70%)`,
            transform: `scale(${bgScale})`,
          }}
        />

        {/* Floating product images — fly outward on scroll */}
        {HERO_IMAGES.map((img, idx) => (
          <div
            key={idx}
            className="absolute pointer-events-none will-change-transform hidden md:block"
            style={{
              ...img.style,
              transform: `translate(${ease * img.dx}px, ${ease * img.dy}px) rotate(${ease * img.rot}deg) scale(${1 + ease * (img.scale - 1)})`,
              opacity: Math.max(0, 1 - p * 2.5),
            }}
          >
            <Image
              src={img.src}
              alt={img.alt}
              fill
              priority={idx < 2}
              sizes="(max-width: 768px) 0px, 30vw"
              className="object-contain drop-shadow-[0_20px_60px_rgba(0,0,0,0.5)]"
            />
          </div>
        ))}

        {/* Mobile hero image — single centered product */}
        <div
          className="absolute right-4 top-[20%] w-[45%] h-[45%] md:hidden pointer-events-none"
          style={{
            opacity: Math.max(0, 1 - p * 2.5),
            transform: `translateY(${ease * -60}px) scale(${1 + ease * 0.3})`,
          }}
        >
          <Image
            src="/products/iphone-15-pro-max.webp"
            alt=""
            fill
            priority
            sizes="45vw"
            className="object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.5)]"
          />
        </div>

        {/* Gradient overlays */}
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/80 to-ink/30 md:to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-transparent to-ink/20" />

        {/* White overlay that fades in as hero explodes out */}
        <div
          className="absolute inset-0 bg-ground pointer-events-none"
          style={{ opacity: overlayOpacity }}
        />

        {/* Hero text */}
        <div className="relative mx-auto flex h-full max-w-[1280px] items-center px-5 md:px-8">
          <div
            className="flex max-w-[640px] flex-col gap-7 will-change-transform"
            style={{
              transform: `translateY(${textY}px)`,
              opacity: textOpacity,
            }}
          >
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-action" />
              <span className="text-[12px] font-bold uppercase tracking-[0.2em] text-action">
                Lab tested devices
              </span>
            </div>

            <h1 className="font-display text-[40px] font-bold leading-[1.02] tracking-[-0.045em] text-white sm:text-[56px] md:text-[72px] lg:text-[82px]">
              Upgrade
              <br />
              smarter.
              <br />
              <span className="text-action">Save bigger.</span>
            </h1>

            <p className="text-[16px] leading-[1.7] text-white/50 md:text-[19px] max-w-[440px]">
              UK used and brand new phones and laptops — every one tested in our own lab, graded honestly, and backed by warranty.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/shop"
                className="group inline-flex h-[56px] items-center gap-3 rounded-full bg-action px-8 text-[15px] font-bold text-on-action transition-all duration-300 hover:shadow-[0_8px_32px_rgba(200,245,66,0.3)] hover:-translate-y-0.5"
              >
                Browse deals
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-on-action/10 transition-transform duration-300 group-hover:translate-x-0.5">
                  <Icon name="arrow" size={14} strokeWidth={2.5} />
                </span>
              </Link>
              <Link
                href="/about"
                className="inline-flex h-[56px] items-center gap-2 rounded-full border border-white/12 px-7 text-[15px] font-semibold text-white/80 transition-all duration-300 hover:bg-white/[0.06] hover:border-white/20 hover:text-white"
              >
                Our story
              </Link>
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <div
          className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3"
          style={{ opacity: scrollIndicatorOpacity }}
        >
          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/30">
            Scroll
          </span>
          <div className="relative h-10 w-px overflow-hidden rounded-full">
            <span className="absolute inset-0 bg-white/10" />
            <span className="absolute left-0 w-full h-[40%] bg-action/60 rounded-full scroll-line-anim" />
          </div>
        </div>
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
                className="group flex flex-col overflow-hidden rounded-[20px] border border-line bg-ground/50 transition-all duration-500 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-black/[0.06]"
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
                  className="group mt-2 inline-flex w-fit items-center gap-2.5 rounded-full bg-ink px-6 py-3 text-[13px] font-bold text-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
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
                    className="group flex w-[200px] shrink-0 flex-col overflow-hidden rounded-[18px] border border-line bg-surface transition-all duration-500 hover:-translate-y-1.5 hover:shadow-lg md:w-auto md:flex-1"
                  >
                    <div className="relative aspect-square overflow-hidden p-4">
                      <Image src={p.image} alt={p.name} fill sizes="200px" className="object-contain p-2 transition-transform duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-110" />
                    </div>
                    <div className="flex flex-col gap-1 border-t border-line/50 p-3.5">
                      <span className="text-[14px] font-bold truncate">{p.name}</span>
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
                  className="group mt-2 inline-flex w-fit items-center gap-2.5 rounded-full bg-ink px-6 py-3 text-[13px] font-bold text-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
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
                    className="group flex w-[200px] shrink-0 flex-col overflow-hidden rounded-[18px] border border-line bg-surface transition-all duration-500 hover:-translate-y-1.5 hover:shadow-lg md:w-auto md:flex-1"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden p-4">
                      <Image src={p.image} alt={p.name} fill sizes="200px" className="object-contain p-2 transition-transform duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-110" />
                    </div>
                    <div className="flex flex-col gap-1 border-t border-line/50 p-3.5">
                      <span className="text-[14px] font-bold truncate">{p.name}</span>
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
                className="group flex flex-col overflow-hidden rounded-[20px] border border-white/[0.06] bg-white/[0.03] transition-all duration-500 hover:bg-white/[0.07] hover:-translate-y-1"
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
