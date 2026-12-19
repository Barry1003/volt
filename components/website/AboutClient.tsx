"use client";

import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { FadeIn } from "./FadeIn";

const VALUES = [
  {
    icon: "lab" as const,
    title: "Tested, not trusted blindly",
    desc: "Every phone, laptop, and tablet passes our 40-point check before it goes on sale. Battery health, screen quality, camera function, speaker output, sensor accuracy — we verify it all in-house.",
  },
  {
    icon: "tag" as const,
    title: "Priced honestly",
    desc: "We publish the grade and the price. No hidden fees, no bait-and-switch. What you see on the site is what you pay at checkout.",
  },
  {
    icon: "shield" as const,
    title: "Backed by warranty",
    desc: "6 months on UK used, 1 year on brand new. If a device fails our test within warranty, we replace it — no arguments, no fine print.",
  },
  {
    icon: "wrench" as const,
    title: "Repairs done right",
    desc: "Our technicians fix screens, batteries, charging ports, and more. Most repairs are done within 24 hours with a 90-day repair warranty.",
  },
];

const TIMELINE = [
  { year: "Started", text: "Opened as a small repair shop on Ikorodu Road, Lagos. One bench, one soldering iron, one dream." },
  { year: "The lab", text: "Built a proper testing lab. Every device that comes through the door — for sale or repair — goes through the same 40-point check." },
  { year: "Online", text: "Launched voltt.store so customers beyond Lagos could shop with the same confidence as a walk-in." },
  { year: "Growing", text: "Thousands of devices sold and repaired. Same lab, same standards, bigger team." },
];

export function AboutClient() {
  return (
    <main className="flex flex-col">
      {/* Hero */}
      <section className="relative overflow-hidden bg-ink pt-[120px] pb-20 md:pt-[140px] md:pb-28">
        <div className="absolute inset-0">
          <div className="absolute right-[-10%] top-[10%] h-[80%] w-[50%] opacity-20 md:opacity-30">
            <Image
              src="/products/macbook-pro-14-hero.webp"
              alt=""
              fill
              sizes="50vw"
              className="object-contain"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/95 to-ink/70" />
        </div>
        <div className="relative mx-auto max-w-[1280px] px-5 md:px-8">
          <FadeIn className="max-w-[600px]">
            <span className="text-[12px] font-bold uppercase tracking-[0.15em] text-white/40">About volt</span>
            <h1 className="mt-3 font-display text-[36px] font-bold leading-[1.1] tracking-[-0.03em] text-white md:text-[52px]">
              A tech lab that also happens to sell gadgets
            </h1>
            <p className="mt-5 text-[16px] leading-relaxed text-white/55 md:text-[18px]">
              We started as repair technicians. That means we know what breaks, what lasts, and what&apos;s worth your money. Every device we sell has been through the same lab that fixes them.
            </p>
          </FadeIn>
        </div>
      </section>

      {/* Values */}
      <section className="bg-ground py-20 md:py-28">
        <div className="mx-auto max-w-[1280px] px-5 md:px-8">
          <FadeIn className="text-center">
            <span className="text-[12px] font-bold uppercase tracking-[0.15em] text-muted-2">What we believe</span>
            <h2 className="mx-auto mt-2 max-w-[500px] font-display text-[32px] font-bold tracking-[-0.03em] md:text-[40px]">
              Our standards
            </h2>
          </FadeIn>

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2">
            {VALUES.map((v, idx) => (
              <FadeIn key={v.title} delay={idx * 80}>
                <div className="flex gap-5 rounded-[20px] border border-line bg-surface p-6 md:p-7">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[12px] bg-action/10 text-ink">
                    <Icon name={v.icon} size={22} />
                  </span>
                  <div className="flex flex-col gap-2">
                    <h3 className="text-[16px] font-bold">{v.title}</h3>
                    <p className="text-[14px] leading-relaxed text-muted">{v.desc}</p>
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* Lab showcase */}
      <section className="bg-surface py-20 md:py-28">
        <div className="mx-auto max-w-[1280px] px-5 md:px-8">
          <div className="flex flex-col gap-10 md:flex-row md:items-center md:gap-16">
            <FadeIn className="flex-1">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[20px] bg-ground">
                <Image
                  src="/products/macbook-pro-14-m3.webp"
                  alt="A device being tested in the volt lab"
                  fill
                  sizes="(max-width: 768px) 90vw, 50vw"
                  className="object-contain p-10"
                />
              </div>
            </FadeIn>
            <FadeIn className="flex-1" delay={100}>
              <div className="flex flex-col gap-5">
                <span className="text-[12px] font-bold uppercase tracking-[0.15em] text-muted-2">The lab</span>
                <h2 className="font-display text-[28px] font-bold tracking-[-0.03em] md:text-[36px]">
                  40 checks before it&apos;s yours
                </h2>
                <p className="text-[15px] leading-relaxed text-muted">
                  Battery health, screen calibration, camera focus, speaker clarity, microphone response, sensor accuracy, port integrity, wireless connectivity, button feedback, water damage indicators — and 30 more points we check before grading a device.
                </p>
                <p className="text-[15px] leading-relaxed text-muted">
                  The same lab that runs these checks also handles repairs. If a technician wouldn&apos;t trust it in their own pocket, it doesn&apos;t go on sale.
                </p>
                <Link
                  href="/services"
                  className="mt-2 inline-flex w-fit items-center gap-2 text-[14px] font-bold text-ink transition-colors hover:text-accent"
                >
                  See all our services <Icon name="arrow" size={14} strokeWidth={2} />
                </Link>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="bg-ground py-20 md:py-28">
        <div className="mx-auto max-w-[1280px] px-5 md:px-8">
          <FadeIn className="text-center">
            <span className="text-[12px] font-bold uppercase tracking-[0.15em] text-muted-2">Our journey</span>
            <h2 className="mt-2 font-display text-[32px] font-bold tracking-[-0.03em] md:text-[40px]">
              How we got here
            </h2>
          </FadeIn>

          <div className="mx-auto mt-12 max-w-[600px]">
            {TIMELINE.map((t, idx) => (
              <FadeIn key={t.year} delay={idx * 80}>
                <div className="flex gap-5 pb-8 last:pb-0">
                  <div className="flex flex-col items-center">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-[12px] font-bold text-white">
                      {idx + 1}
                    </span>
                    {idx < TIMELINE.length - 1 && <span className="mt-2 w-px flex-1 bg-ink/15" />}
                  </div>
                  <div className="flex flex-col gap-1.5 pt-1.5">
                    <h3 className="text-[15px] font-bold">{t.year}</h3>
                    <p className="text-[14px] leading-relaxed text-muted">{t.text}</p>
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-surface py-20 md:py-28">
        <div className="mx-auto max-w-[1280px] px-5 md:px-8">
          <FadeIn>
            <div className="flex flex-col items-center gap-6 text-center">
              <h2 className="font-display text-[28px] font-bold tracking-[-0.03em] md:text-[36px]">
                Come see for yourself
              </h2>
              <p className="max-w-[400px] text-[15px] leading-relaxed text-muted">
                Walk into the store, watch us test a device, ask questions. Or browse the shop online — same lab, same standards.
              </p>
              <div className="flex gap-3">
                <Link
                  href="/shop"
                  className="inline-flex h-[48px] items-center gap-2 rounded-[10px] bg-ink px-6 text-[14px] font-bold text-white transition-all duration-200 hover:-translate-y-0.5"
                >
                  Shop now <Icon name="arrow" size={14} strokeWidth={2} />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex h-[48px] items-center gap-2 rounded-[10px] border border-ink px-6 text-[14px] font-bold text-ink transition-all duration-200 hover:bg-ink/[0.03]"
                >
                  Visit us
                </Link>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>
    </main>
  );
}
