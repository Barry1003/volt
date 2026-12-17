"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";

const links = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Shop", href: "/shop" },
  { label: "Contact", href: "/contact" },
];

export function WebsiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (menuOpen) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen]);

  const active = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  const darkHeroPages = ["/", "/about", "/services", "/contact"];
  const dark = darkHeroPages.includes(pathname) && !scrolled;

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 ${
          scrolled
            ? "bg-white/90 backdrop-blur-xl border-b border-black/[0.06] shadow-[0_1px_3px_rgb(0,0,0,0.04)]"
            : "bg-transparent"
        }`}
      >
        <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between px-5 md:px-8">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5" aria-label="volt. home">
            <span className="grid h-[32px] w-[32px] place-items-center rounded-[9px] bg-action text-on-action">
              <Icon name="bolt" size={16} />
            </span>
            <span className={`font-display text-[20px] font-bold tracking-[-0.03em] transition-colors duration-500 ${dark ? "text-white" : "text-ink"}`}>
              volt.
            </span>
          </Link>

          {/* Desktop nav */}
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <Link
                key={l.label}
                href={l.href}
                className={`relative px-4 py-2 text-[14px] font-semibold transition-colors duration-300 rounded-lg ${
                  active(l.href)
                    ? dark ? "text-white" : "text-ink"
                    : dark
                      ? "text-white/60 hover:text-white hover:bg-white/[0.06]"
                      : "text-ink/55 hover:text-ink hover:bg-black/[0.03]"
                }`}
              >
                {l.label}
                {active(l.href) && (
                  <span className="absolute bottom-0 left-4 right-4 h-[2px] rounded-full bg-action" />
                )}
              </Link>
            ))}
          </nav>

          {/* Desktop CTA */}
          <div className="hidden items-center gap-3 md:flex">
            <Link
              href="/shop"
              className={`inline-flex h-[40px] items-center gap-2 rounded-[10px] px-5 text-[13px] font-bold transition-all duration-300 hover:-translate-y-0.5 ${
                dark
                  ? "bg-white text-ink hover:bg-white/90"
                  : "bg-ink text-white hover:bg-ink/90"
              }`}
            >
              Shop now
              <Icon name="arrow" size={14} strokeWidth={2} />
            </Link>
          </div>

          {/* Mobile menu toggle */}
          <button
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen(!menuOpen)}
            className={`grid h-11 w-11 place-items-center rounded-[10px] border md:hidden transition-colors duration-300 ${
              dark
                ? "border-white/15 bg-white/[0.06] text-white"
                : "border-line bg-surface text-ink"
            }`}
          >
            <Icon name={menuOpen ? "x" : "menu"} size={18} />
          </button>
        </div>
      </header>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="fixed inset-0 z-[49] md:hidden">
          <button
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-ink/40 animate-fade-in"
          />
          <nav
            className="absolute right-0 top-0 h-full w-[280px] bg-white animate-slide-in-right flex flex-col pt-[80px] px-5"
            aria-label="Mobile menu"
          >
            {links.map((l) => (
              <Link
                key={l.label}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className={`flex min-h-[52px] items-center border-b border-black/[0.06] text-[16px] font-semibold transition-colors ${
                  active(l.href) ? "text-ink" : "text-ink/55"
                }`}
              >
                {l.label}
                {active(l.href) && (
                  <span className="ml-auto h-2 w-2 rounded-full bg-action" />
                )}
              </Link>
            ))}
            <Link
              href="/shop"
              onClick={() => setMenuOpen(false)}
              className="mt-6 flex h-[48px] items-center justify-center gap-2 rounded-[10px] bg-ink text-[14px] font-bold text-white"
            >
              Shop now
              <Icon name="arrow" size={14} strokeWidth={2} />
            </Link>
          </nav>
        </div>
      )}
    </>
  );
}
