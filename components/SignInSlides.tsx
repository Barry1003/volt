"use client";

import Image from "next/image";
import { useState } from "react";
import { useReducedMotion } from "@/lib/persisted";

const SLIDE_MS = 5000;
const OUT_MS = 180;
const EASE = "cubic-bezier(.2,.8,.2,1)";

/**
 * Out, then in: the old slide is gone before the new one starts, so two slides' text and devices are never
 * on screen together (a crossfade stacked the headlines on top of each other).
 */
const swap = (current: boolean, inMs: number) =>
  current
    ? `opacity ${inMs}ms ${EASE} ${OUT_MS + 40}ms, transform ${inMs}ms ${EASE} ${OUT_MS + 40}ms`
    : `opacity ${OUT_MS}ms ease-out, transform ${OUT_MS}ms ease-out`;

/** What the sign-in panel cycles through. Every line here repeats a promise made elsewhere on the site. */
const slides = [
  {
    image: "/products/iphone-15-pro-max-hero.webp",
    title: ["Every phone checked", "in our own lab."],
    line: "40-point check · 12-month warranty · Lagos same-day",
  },
  {
    image: "/products/macbook-pro-14-hero.webp",
    title: ["Laptops with the", "battery health shown."],
    line: "New and UK used · battery read on every unit",
  },
  {
    image: "/products/cracked-phone.webp",
    title: ["Cracked screen?", "Fixed the same day."],
    line: "Repairs in Lagos · 90-day warranty on the fix",
  },
  {
    image: "/products/galaxy-s24-ultra.webp",
    title: ["Pay the way", "that suits you."],
    line: "Card · Bank transfer · Pay on delivery",
  },
];

/**
 * The dark brand panel on the sign-in page, as a slideshow: each slide crossfades in with its device,
 * a line of copy and a progress bar that times it. Pauses while hovered or focused; with reduced motion it stays on
 * the first slide until someone picks another.
 */
export function SignInSlides() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();
  const n = slides.length;

  return (
    <div
      className="flex flex-1 flex-col md:justify-between"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Why volt."
    >
      <div className="flex items-end gap-4 px-5 pb-4 pt-4 md:flex-1 md:flex-col md:items-stretch md:justify-between md:gap-0 md:p-0 md:pt-6">
        {/* devices: stacked, only the current one visible */}
        <div className="relative order-2 h-[112px] w-[96px] shrink-0 md:order-none md:mx-auto md:my-auto md:h-[min(46vh,440px)] md:w-full md:max-w-[460px] md:flex-none">
          {slides.map((s, k) => (
            <div
              key={s.image}
              aria-hidden={k !== i}
              className="absolute inset-0 motion-reduce:!transition-none"
              style={{ opacity: k === i ? 1 : 0, transform: k === i ? "none" : k < i ? "translateX(-24px) scale(.97)" : "translateX(24px) scale(.97)", transition: swap(k === i, 480) }}
            >
              <Image src={s.image} alt="" fill priority={k === 0} sizes="(min-width: 768px) 460px, 96px" className="object-contain" />
            </div>
          ))}
        </div>

        {/* copy: a grid so every slide's text shares one cell and the panel never jumps in height */}
        <div className="grid flex-1 md:flex-none" aria-live={paused ? "polite" : "off"}>
          {slides.map((s, k) => (
            <div
              key={s.line}
              aria-hidden={k !== i}
              className="col-start-1 row-start-1 flex flex-col gap-1.5 motion-reduce:!transition-none md:gap-2"
              style={{ opacity: k === i ? 1 : 0, transform: k === i ? "none" : "translateY(10px)", transition: swap(k === i, 360) }}
            >
              <p className="font-display text-[24px] font-bold leading-[1.05] tracking-[-0.03em] md:text-[44px]">
                {s.title[0]} <br className="hidden md:block" />
                {s.title[1]}
              </p>
              <p className="text-[13px] text-white/60 md:text-[15px]">{s.line}</p>
            </div>
          ))}
        </div>
      </div>

      {/* one bar per slide; the current one fills while it is shown */}
      <div className="flex gap-2 px-5 pb-5 md:px-0 md:pb-0 md:pt-8">
        {slides.map((s, k) => (
          <button
            key={s.image}
            type="button"
            onClick={() => setI(k)}
            aria-label={`Slide ${k + 1} of ${n}: ${s.title.join(" ")}`}
            aria-current={k === i}
            className="group flex min-h-6 flex-1 items-center md:max-w-16"
          >
            <span className="relative block h-[3px] w-full overflow-hidden rounded-full bg-white/20 transition-colors group-hover:bg-white/35">
              {k === i && (
                <span
                  key={`${i}-${reduced}`}
                  className="absolute inset-0 origin-left bg-action"
                  style={reduced ? undefined : { animation: `progress ${SLIDE_MS}ms linear forwards`, animationPlayState: paused ? "paused" : "running" }}
                  // The bar is the clock: when it fills, the next slide comes in, so pausing holds both.
                  onAnimationEnd={() => setI((v) => (v + 1) % n)}
                />
              )}
              {k < i && <span className="absolute inset-0 bg-white/60" />}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
