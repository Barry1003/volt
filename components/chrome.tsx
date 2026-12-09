"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { useCart } from "@/lib/cart";
import { useWishlist } from "@/lib/wishlist";
import { Icon, IconName } from "./icons";

export function Logo({ size = "md" }: { size?: "md" | "sm" }) {
  const box = size === "md" ? "h-[34px] w-[34px] rounded-[10px]" : "h-[30px] w-[30px] rounded-[9px]";
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="volt. home">
      <span className={`grid place-items-center bg-action text-on-action ${box}`}>
        <Icon name="bolt" size={size === "md" ? 18 : 16} />
      </span>
      <span className={`font-display font-bold tracking-[-0.03em] ${size === "md" ? "text-[22px]" : "text-[20px]"}`}>
        volt.
      </span>
    </Link>
  );
}

export function IconButton({
  icon,
  label,
  href,
  onClick,
  badge,
  className = "",
}: {
  icon: IconName;
  label: string;
  href?: string;
  onClick?: () => void;
  badge?: number;
  className?: string;
}) {
  const inner = (
    <>
      <Icon name={icon} size={18} />
      {badge ? (
        <span className="num absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-action px-1 text-xs font-bold text-on-action">
          {badge}
        </span>
      ) : null}
    </>
  );
  const cls = `relative grid h-11 w-11 place-items-center rounded-full border border-black/[0.08] bg-white/70 text-ink transition hover:bg-white ${className}`;
  return href ? (
    <Link href={href} aria-label={label} className={cls}>
      {inner}
    </Link>
  ) : (
    <button type="button" aria-label={label} onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

/** Fired when ⌘K is pressed on the shop page, so the visible search box takes focus. */
export const SEARCH_EVENT = "volt:focus-search";

const links = [
  { label: "Explore", href: "/" },
  { label: "Phones", href: "/?cat=phones" },
  { label: "Laptops", href: "/?cat=laptops" },
  { label: "Repairs", href: "/repairs" },
  { label: "Deals", href: "/?cat=deals" },
];

function NavLinks() {
  const pathname = usePathname();
  const params = useSearchParams();
  const cat = params.get("cat");
  const active = (href: string) => {
    if (href === "/repairs") return pathname.startsWith("/repairs");
    if (href.startsWith("/product")) return false;
    if (pathname.startsWith("/product")) {
      return false;
    }
    if (pathname !== "/") return false;
    const c = href.split("cat=")[1] ?? null;
    return c === cat;
  };
  return (
    <nav aria-label="Main" className="hidden items-center gap-8 lg:flex">
      {links.map((l) => (
        <Link
          key={l.label}
          href={l.href}
          className={`text-sm transition hover:text-ink ${active(l.href) ? "font-bold text-ink" : "font-medium text-muted-2"}`}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}

/** Desktop header. On phones it shows a compact logo bar (Explore) or nothing (inner pages use MobileBar). */
export function SiteHeader({ mobileHome = false }: { mobileHome?: boolean }) {
  const { count } = useCart();
  const { slugs } = useWishlist();
  const router = useRouter();
  const pathname = usePathname();

  // ⌘K / Ctrl+K jumps to search from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (pathname === "/") window.dispatchEvent(new Event(SEARCH_EVENT));
        else router.push("/?focus=search");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pathname, router]);
  return (
    <header
      className={`sticky top-0 z-40 border-b border-black/[0.06] bg-ground/85 backdrop-blur-xl ${mobileHome ? "" : "hidden md:block"}`}
    >
      <div className="mx-auto flex h-[64px] max-w-[1440px] items-center justify-between px-4 md:h-[76px] md:px-8">
        <Logo />
        <Suspense fallback={<span />}>
          <NavLinks />
        </Suspense>
        <div className="flex items-center gap-2 md:gap-3">
          <Link
            href="/?focus=search"
            className="hidden items-center gap-2.5 rounded-full border border-black/[0.08] bg-black/[0.03] py-2.5 pl-4 pr-3 text-sm font-medium text-faint transition hover:border-black/20 xl:flex"
          >
            <Icon name="search" size={18} className="text-muted-2" />
            <span className="w-[190px] whitespace-nowrap">Search phones, laptops…</span>
            <kbd className="rounded-md bg-black/[0.06] px-1.5 py-0.5 font-mono text-xs text-muted-2">⌘K</kbd>
          </Link>
          <IconButton icon="heart" label={`Saved, ${slugs.length} ${slugs.length === 1 ? "item" : "items"}`} href="/?cat=saved" badge={slugs.length} className="hidden sm:grid" />
          <IconButton icon="cart" label={`Cart, ${count} ${count === 1 ? "item" : "items"}`} href="/cart" badge={count} />
        </div>
      </div>
    </header>
  );
}

/** Phone-only top bar for inner pages: back button + title + optional actions. */
export function MobileBar({
  title,
  back = true,
  right,
}: {
  title?: string;
  back?: boolean;
  right?: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <div className="sticky top-0 z-40 flex items-center gap-3 bg-ground/90 px-4 py-2.5 backdrop-blur-xl md:hidden">
      {back && (
        <button
          type="button"
          aria-label="Go back"
          onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
          className="grid h-11 w-11 place-items-center rounded-full border border-black/[0.08] bg-white"
        >
          <Icon name="left" size={18} strokeWidth={2} />
        </button>
      )}
      {title && <h1 className="font-display text-[22px] font-bold tracking-[-0.02em]">{title}</h1>}
      <div className="ml-auto flex items-center gap-2">{right}</div>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="mt-auto bg-ink text-white">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-7 md:flex-row md:items-center md:justify-between md:px-8">
        <div className="flex items-center gap-2.5">
          <span className="font-display text-xl font-bold tracking-[-0.03em]">volt.</span>
          <span className="text-sm font-medium text-faint">Phones, laptops and repairs you can trust.</span>
        </div>
        <div className="flex flex-wrap gap-x-7 gap-y-2 text-sm font-semibold text-white/85">
          <Link href="/">Shop</Link>
          <Link href="/?cat=saved">Saved</Link>
          <Link href="/repairs">Repairs</Link>
          <Link href="/cart">Cart</Link>
        </div>
      </div>
    </footer>
  );
}

export function MobileTabBar() {
  const pathname = usePathname();
  const params = useSearchParams();
  const { count } = useCart();
  const saved = pathname === "/" && params.get("cat") === "saved";
  const tabs: { label: string; icon: IconName; href: string; on: boolean; badge?: number }[] = [
    { label: "Shop", icon: "compass", href: "/", on: pathname === "/" && !saved },
    { label: "Saved", icon: "heart", href: "/?cat=saved", on: saved },
    { label: "Repairs", icon: "wrench", href: "/repairs", on: pathname.startsWith("/repairs") },
    { label: "Cart", icon: "cart", href: "/cart", on: pathname === "/cart", badge: count },
  ];
  return (
    <nav
      aria-label="Tabs"
      className="fixed inset-x-4 bottom-4 z-40 flex h-[60px] items-center justify-between rounded-full border border-black/[0.08] bg-white/90 px-4 shadow-[0_10px_30px_rgba(0,0,0,0.12)] backdrop-blur-xl md:hidden"
    >
      {tabs.map((t) =>
        t.on ? (
          <Link key={t.label} href={t.href} aria-current="page" className="flex items-center gap-1.5 rounded-full bg-action px-4 py-2.5 text-[13px] font-bold text-on-action">
            <Icon name={t.icon} size={18} />
            {t.label}
          </Link>
        ) : (
          <Link key={t.label} href={t.href} className="relative flex min-w-11 flex-col items-center gap-0.5 px-1.5 text-xs font-bold text-muted-2">
            <Icon name={t.icon} size={18} />
            {t.label}
            {t.badge ? (
              <span className="num absolute -top-1.5 right-0 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-action px-1 text-xs font-bold text-on-action">{t.badge}</span>
            ) : null}
          </Link>
        ),
      )}
    </nav>
  );
}

/** Fixed bottom action bar for phones (buy, check out, place order). */
export function MobileActionBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/[0.08] bg-white px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 md:hidden">
      {children}
    </div>
  );
}
