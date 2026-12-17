"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { naira, type Product } from "@/lib/data";
import { Icon } from "./icons";
import "./storefront.css";

/** A schematic phone, not a teardown photograph of any particular model. */
export function HeroCarousel({ products }: { products: Product[] }) {
  const scene = useRef<HTMLElement>(null);
  const phone = products.find((p) => p.slug === "iphone-15-pro-max") ?? products.find((p) => p.kind === "phone");

  useEffect(() => {
    const el = scene.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const draw = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const sticky = el.firstElementChild as HTMLElement | null;
      const top = sticky ? parseFloat(getComputedStyle(sticky).top) || 0 : 0;
      const range = Math.max(1, el.offsetHeight - (sticky?.offsetHeight ?? window.innerHeight));
      const progress = Math.max(0, Math.min(1, (top - rect.top) / range));
      // Open in the first half, inspect, then close into a complete device.
      const spread = reduced.matches ? 0.55 : progress < 0.5 ? 0.12 + progress * 1.76 : Math.max(0, 1 - (progress - 0.58) / 0.42);
      el.style.setProperty("--spread", String(Math.min(1, spread)));
      el.style.setProperty("--progress", String(progress));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
    draw();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    reduced.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      reduced.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <>
      <section ref={scene} className="sf-hero" aria-label="Inside the volt lab">
        <div className="sf-hero-sticky">
          <div className="sf-hero-topline"><span>GOOD TECH. THOROUGHLY CHECKED.</span><span>LAGOS, NIGERIA <span className="sf-status-dot" /></span></div>
          <div className="sf-hero-copy">
            <p className="sf-eyebrow">A closer look. A better buy.</p>
            <h2>Good tech.<br />Nothing<br /><span>to hide.</span></h2>
            <p>Great on the outside. Checked on the inside. Discover phones and laptops that earn their place in your everyday.</p>
            <a href="#shop" className="sf-button sf-button-dark">Shop the collection <Icon name="arrow" size={17} /></a>
            <span className="sf-hero-scroll"><span className="sf-scroll-line" /> Scroll to look inside</span>
          </div>
          <div className="sf-phone-scene" role="img" aria-label="Illustrated phone with a display, circuit board, battery and speakers separating for a 40-point inspection, then reassembling as you scroll.">
            <span className="sf-orbit sf-orbit-one" /><span className="sf-orbit sf-orbit-two" />
            <div className="sf-phone-shadow" />
            <div className="sf-phone-assembly" aria-hidden="true">
              <div className="sf-phone-layer sf-phone-back"><div className="sf-coil" /><span className="sf-back-mark">v.</span><i className="sf-side-button" /><i className="sf-side-button sf-side-button-two" /></div>
              <div className="sf-phone-layer sf-phone-board">
                <div className="sf-board-traces" />
                <div className="sf-camera-cluster"><i /><i /><i /><b /></div>
                <div className="sf-chip sf-chip-main"><span>volt.</span><small>LAB CHECKED</small></div>
                <div className="sf-chip sf-chip-small" />
                <div className="sf-board-contacts">{Array.from({ length: 10 }, (_, i) => <i key={i} />)}</div>
              </div>
              <div className="sf-phone-layer sf-phone-battery"><span className="sf-battery-plus">+</span><Icon name="bolt" size={35} /><strong>Power for<br />your everyday.</strong><small>RECHARGEABLE LI-ION<br />BATTERY HEALTH CHECKED</small><span className="sf-battery-marks">↻ &nbsp; + &nbsp; −</span></div>
              <div className="sf-phone-layer sf-speaker"><i /><i /><i /><i /><i /><i /><i /><i /></div>
              <div className="sf-phone-layer sf-phone-display"><div className="sf-screen-art"><span /><span /><span /></div><div className="sf-screen-island" /><div className="sf-screen-type"><small>BUILT FOR YOUR EVERYDAY</small><strong>hello.</strong><span>All good. Inside and out.</span></div><div className="sf-screen-home" /></div>
            </div>
            <div className="sf-part-label sf-part-display"><b>01</b><span>Display & touch<small>Every pixel. Every response.</small></span></div>
            <div className="sf-part-label sf-part-board"><b>02</b><span>Performance<small>Board, cameras & connections.</small></span></div>
            <div className="sf-part-label sf-part-battery"><b>03</b><span>Battery health<small>Power you can count on.</small></span></div>
            <span className="sf-schematic-note">AN ILLUSTRATED LOOK INSIDE</span>
          </div>
          <div className="sf-hero-bottom"><div><strong className="num">40</strong><span>points checked.<br />One less thing to worry about.</span></div><p>From the first touch to the last charge.<br /><span>That’s the volt. standard.</span></p><div className="sf-progress"><span /></div></div>
        </div>
      </section>
      <div className="sf-hero-product">
        <span className="sf-check-mark"><Icon name="check" size={21} /></span>
        <div className="sf-hero-product-copy"><p className="sf-eyebrow">Back together. Ready for you.</p><h3>Checked with care. Chosen with confidence.</h3></div>
        {phone ? <Link href={`/product/${phone.slug}`} className="sf-hero-product-link"><span className="sf-hero-product-photo"><Image src={phone.image} alt="" fill sizes="64px" className="object-contain" /></span><span>{phone.name}<small className="num">{naira(phone.price)}</small></span><Icon name="arrow" size={20} /></Link> : <a href="#shop" className="sf-button sf-button-dark">Explore the collection <Icon name="arrow" size={17} /></a>}
      </div>
    </>
  );
}
