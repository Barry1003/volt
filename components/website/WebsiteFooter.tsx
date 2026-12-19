"use client";

import Link from "next/link";
import { Icon } from "@/components/icons";
import { useContact } from "@/lib/store-info";
import { SOCIALS, whatsappLink } from "@/lib/store";
import { localPhone } from "@/lib/validate";
import { SocialIcon } from "./SocialIcon";

export function WebsiteFooter() {
  const c = useContact();
  const socials = SOCIALS.filter((s) => c[s.key]);

  return (
    <footer className="bg-ink text-white [&_:focus-visible]:outline-white">
      <div className="mx-auto max-w-[1280px] px-5 pt-16 pb-8 md:px-8">
        {/* Top: brand + CTA */}
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-3">
            <span className="flex items-center gap-2.5">
              <span className="grid h-[28px] w-[28px] place-items-center rounded-[8px] bg-action text-on-action">
                <Icon name="bolt" size={14} />
              </span>
              <span className="font-display text-xl font-bold tracking-[-0.03em]">volt.</span>
            </span>
            <p className="max-w-[380px] text-[15px] leading-relaxed text-white/60">
              New, UK used and refurbished phones and laptops, checked in our own lab. Same-day repairs in Lagos.
            </p>
          </div>
          <Link
            href="/shop"
            className="inline-flex h-[44px] w-fit items-center gap-2 rounded-[10px] bg-action px-6 text-[14px] font-bold text-on-action transition-all duration-200 hover:-translate-y-0.5"
          >
            Browse the shop
            <Icon name="arrow" size={14} strokeWidth={2} />
          </Link>
        </div>

        {/* Grid */}
        <div className="mt-12 grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4">
          <nav aria-label="Pages" className="flex flex-col gap-1">
            <h2 className="pb-2 text-[12px] font-bold uppercase tracking-[0.12em] text-white/40">Pages</h2>
            {[
              { label: "Home", href: "/" },
              { label: "About", href: "/about" },
              { label: "Services", href: "/services" },
              { label: "Contact", href: "/contact" },
            ].map((l) => (
              <Link key={l.label} href={l.href} className="flex min-h-10 items-center text-[14px] font-semibold text-white/70 transition-colors hover:text-white">
                {l.label}
              </Link>
            ))}
          </nav>

          <nav aria-label="Shop" className="flex flex-col gap-1">
            <h2 className="pb-2 text-[12px] font-bold uppercase tracking-[0.12em] text-white/40">Shop</h2>
            {[
              { label: "All gadgets", href: "/shop" },
              { label: "Phones", href: "/shop?cat=phones" },
              { label: "Laptops", href: "/shop?cat=laptops" },
              { label: "Deals", href: "/shop?cat=deals" },
              { label: "Book a repair", href: "/repairs" },
            ].map((l) => (
              <Link key={l.label} href={l.href} className="flex min-h-10 items-center text-[14px] font-semibold text-white/70 transition-colors hover:text-white">
                {l.label}
              </Link>
            ))}
          </nav>

          <nav aria-label="Help" className="flex flex-col gap-1">
            <h2 className="pb-2 text-[12px] font-bold uppercase tracking-[0.12em] text-white/40">Help</h2>
            <Link href="/contact" className="flex min-h-10 items-center text-[14px] font-semibold text-white/70 transition-colors hover:text-white">
              Contact us
            </Link>
            <Link href="/contact#faq" className="flex min-h-10 items-center text-[14px] font-semibold text-white/70 transition-colors hover:text-white">
              Common questions
            </Link>
            <Link href="/account" className="flex min-h-10 items-center text-[14px] font-semibold text-white/70 transition-colors hover:text-white">
              Your orders
            </Link>
            {c.whatsapp && (
              <a href={whatsappLink(c.whatsapp, "")} target="_blank" rel="noopener noreferrer" className="flex min-h-10 items-center text-[14px] font-semibold text-white/70 transition-colors hover:text-white">
                Chat on WhatsApp
              </a>
            )}
            {c.phone && (
              <a href={`tel:${c.phone}`} className="flex min-h-10 items-center text-[14px] font-semibold text-white/70 transition-colors hover:text-white num">
                {localPhone(c.phone)}
              </a>
            )}
            {c.email && (
              <a href={`mailto:${c.email}`} className="flex min-h-10 items-center text-[14px] font-semibold text-white/70 transition-colors hover:text-white break-all">
                {c.email}
              </a>
            )}
          </nav>

          <div className="flex flex-col gap-1">
            <h2 className="pb-2 text-[12px] font-bold uppercase tracking-[0.12em] text-white/40">Visit</h2>
            {c.address && <p className="text-[14px] font-semibold text-white/70 pt-1">{c.address}</p>}
            <p className="text-[13px] text-white/40 pt-1">Walk-in repairs and pickups</p>
            {socials.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-3" aria-label="Social media">
                {socials.map((s) => (
                  <a
                    key={s.key}
                    href={s.url(c[s.key]!)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-[8px] bg-white/[0.08] px-3 text-[12px] font-semibold text-white/70 transition-colors hover:bg-white/[0.14] hover:text-white"
                    aria-label={s.label}
                  >
                    <SocialIcon name={s.key} size={15} />
                    {s.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-12 flex items-center justify-between border-t border-white/[0.08] pt-6">
          <p className="text-[13px] text-white/40">&copy; {new Date().getFullYear()} volt. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
