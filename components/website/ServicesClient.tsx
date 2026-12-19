"use client";

import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { FadeIn } from "./FadeIn";

const REPAIRS = [
  { problem: "Cracked screen", time: "2 hours", price: "From ₦85,000" },
  { problem: "Battery replacement", time: "1 hour", price: "From ₦45,000" },
  { problem: "Not charging", time: "1 hour", price: "From ₦30,000" },
  { problem: "Back glass", time: "3 hours", price: "From ₦60,000" },
  { problem: "Camera repair", time: "2 hours", price: "From ₦55,000" },
  { problem: "Speaker or mic", time: "1 hour", price: "From ₦25,000" },
  { problem: "Water damage", time: "Varies", price: "Free diagnosis" },
];

const LAB_CHECKS = [
  "Battery health percentage",
  "Screen calibration and dead pixels",
  "Front and rear camera focus",
  "Speaker and microphone clarity",
  "All sensors (accelerometer, gyroscope, proximity)",
  "Charging port and wireless charging",
  "Wi-Fi and Bluetooth connectivity",
  "Button and switch response",
  "Water damage indicator check",
  "Face ID / Touch ID / fingerprint",
  "GPS and cellular signal",
  "Storage health and speed",
];

export function ServicesClient() {
  return (
    <main className="flex flex-col">
      {/* Hero */}
      <section className="relative overflow-hidden bg-ink pt-[120px] pb-20 md:pt-[140px] md:pb-28">
        <div className="absolute inset-0">
          <div className="absolute right-[-5%] bottom-0 h-[70%] w-[40%] opacity-20">
            <Image src="/products/cracked-phone.webp" alt="" fill sizes="40vw" className="object-contain" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/95 to-ink/70" />
        </div>
        <div className="relative mx-auto max-w-[1280px] px-5 md:px-8">
          <FadeIn className="max-w-[600px]">
            <span className="text-[12px] font-bold uppercase tracking-[0.15em] text-white/40">Services</span>
            <h1 className="mt-3 font-display text-[36px] font-bold leading-[1.1] tracking-[-0.03em] text-white md:text-[52px]">
              Repairs, testing, and warranty — all under one roof
            </h1>
            <p className="mt-5 text-[16px] leading-relaxed text-white/55 md:text-[18px]">
              Whether you&apos;re buying a device, fixing one, or just want to know if yours is still healthy — we&apos;ve got you covered.
            </p>
          </FadeIn>
        </div>
      </section>

      {/* Repairs */}
      <section className="bg-ground py-20 md:py-28">
        <div className="mx-auto max-w-[1280px] px-5 md:px-8">
          <div className="flex flex-col gap-12 md:flex-row md:gap-16">
            <FadeIn className="md:w-[400px] md:shrink-0">
              <div className="flex flex-col gap-5">
                <span className="grid h-12 w-12 place-items-center rounded-[12px] bg-action/10 text-ink">
                  <Icon name="wrench" size={24} />
                </span>
                <h2 className="font-display text-[28px] font-bold tracking-[-0.03em] md:text-[36px]">
                  Device repairs
                </h2>
                <p className="text-[15px] leading-relaxed text-muted">
                  Walk in or book online. Our technicians handle iPhones, Samsung, Pixel, MacBooks, and more. Most repairs are done the same day, and every fix comes with a 90-day warranty.
                </p>
                <div className="flex flex-col gap-3 pt-2">
                  <Link
                    href="/repairs"
                    className="inline-flex h-[48px] w-fit items-center gap-2 rounded-[10px] bg-ink px-6 text-[14px] font-bold text-white transition-all duration-200 hover:-translate-y-0.5"
                  >
                    Book a repair <Icon name="arrow" size={14} strokeWidth={2} />
                  </Link>
                  <p className="text-[13px] text-muted">Free pickup and drop-off in Lagos.</p>
                </div>
              </div>
            </FadeIn>

            <FadeIn className="flex-1" delay={100}>
              <div className="overflow-hidden rounded-[20px] border border-line bg-surface">
                <div className="border-b border-line bg-ground/50 px-5 py-3">
                  <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-muted-2">Common repairs</span>
                </div>
                <ul className="divide-y divide-line">
                  {REPAIRS.map((r) => (
                    <li key={r.problem} className="flex items-center justify-between gap-4 px-5 py-3.5">
                      <span className="text-[14px] font-semibold">{r.problem}</span>
                      <span className="flex items-center gap-4 text-[13px]">
                        <span className="hidden text-muted sm:inline">{r.time}</span>
                        <span className="num font-semibold text-ink">{r.price}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* Lab testing */}
      <section className="bg-surface py-20 md:py-28">
        <div className="mx-auto max-w-[1280px] px-5 md:px-8">
          <div className="flex flex-col gap-12 md:flex-row-reverse md:gap-16">
            <FadeIn className="md:w-[400px] md:shrink-0">
              <div className="flex flex-col gap-5">
                <span className="grid h-12 w-12 place-items-center rounded-[12px] bg-action/10 text-ink">
                  <Icon name="lab" size={24} />
                </span>
                <h2 className="font-display text-[28px] font-bold tracking-[-0.03em] md:text-[36px]">
                  Lab testing
                </h2>
                <p className="text-[15px] leading-relaxed text-muted">
                  Every device — whether we&apos;re selling it, buying it, or repairing it — goes through the same comprehensive check. No shortcuts, no guesswork.
                </p>
                <p className="text-[15px] leading-relaxed text-muted">
                  After testing, we assign a grade: Brand New, Excellent (Grade A), or Good (Grade B). The grade and the price match — always.
                </p>
              </div>
            </FadeIn>

            <FadeIn className="flex-1" delay={100}>
              <div className="overflow-hidden rounded-[20px] border border-line bg-ground/50">
                <div className="border-b border-line bg-surface/80 px-5 py-3">
                  <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-muted-2">What we check</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2">
                  {LAB_CHECKS.map((c, idx) => (
                    <div key={c} className="flex items-center gap-3 border-b border-line px-5 py-3 last:border-b-0 sm:odd:border-r">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-action/15 text-ink">
                        <Icon name="check" size={12} strokeWidth={2.5} />
                      </span>
                      <span className="text-[13px] font-medium text-ink-2">{c}</span>
                    </div>
                  ))}
                </div>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* Warranty */}
      <section className="bg-ground py-20 md:py-28">
        <div className="mx-auto max-w-[1280px] px-5 md:px-8">
          <FadeIn className="text-center">
            <span className="text-[12px] font-bold uppercase tracking-[0.15em] text-muted-2">Warranty</span>
            <h2 className="mx-auto mt-2 max-w-[500px] font-display text-[32px] font-bold tracking-[-0.03em] md:text-[40px]">
              We stand behind what we sell
            </h2>
          </FadeIn>

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                title: "Brand new",
                period: "1-year warranty",
                desc: "Sealed box, original maker's warranty plus volt's own guarantee. Any manufacturing defect within 12 months — we replace it.",
                icon: "star" as const,
              },
              {
                title: "UK used — Excellent",
                period: "6-month warranty",
                desc: "Grade A: no marks, battery 90%+. If it develops a fault not caused by damage within 6 months, it's on us.",
                icon: "shield" as const,
              },
              {
                title: "UK used — Good",
                period: "6-month warranty",
                desc: "Grade B: light marks, battery 85%+. Same 6-month coverage. The grade affects the price, not the warranty.",
                icon: "shield" as const,
              },
            ].map((w, idx) => (
              <FadeIn key={w.title} delay={idx * 80}>
                <div className="flex flex-col gap-4 rounded-[20px] border border-line bg-surface p-6 md:p-7">
                  <span className="grid h-10 w-10 place-items-center rounded-[10px] bg-action/10 text-ink">
                    <Icon name={w.icon} size={20} />
                  </span>
                  <div className="flex flex-col gap-1">
                    <h3 className="text-[16px] font-bold">{w.title}</h3>
                    <span className="text-[13px] font-bold text-accent">{w.period}</span>
                  </div>
                  <p className="text-[14px] leading-relaxed text-muted">{w.desc}</p>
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
                Need help with your device?
              </h2>
              <p className="max-w-[400px] text-[15px] leading-relaxed text-muted">
                Book a repair online, or walk into the store. We&apos;ll diagnose the problem for free.
              </p>
              <div className="flex gap-3">
                <Link
                  href="/repairs"
                  className="inline-flex h-[48px] items-center gap-2 rounded-[10px] bg-ink px-6 text-[14px] font-bold text-white transition-all duration-200 hover:-translate-y-0.5"
                >
                  Book a repair <Icon name="arrow" size={14} strokeWidth={2} />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex h-[48px] items-center gap-2 rounded-[10px] border border-ink px-6 text-[14px] font-bold text-ink transition-all duration-200 hover:bg-ink/[0.03]"
                >
                  Contact us
                </Link>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>
    </main>
  );
}
