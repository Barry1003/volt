"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { useSession } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { useIsClient } from "@/lib/persisted";
import { useWishlist } from "@/lib/wishlist";
import { Icon, IconName } from "./icons";
import { RollingNumber } from "./RollingNumber";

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
  cartTarget,
  className = "",
}: {
  icon: IconName;
  label: string;
  href?: string;
  onClick?: () => void;
  badge?: number;
  /** Marks the icon that "add to cart" flies into. */
  cartTarget?: boolean;
  className?: string;
}) {
  const inner = (
    <>
      <Icon name={icon} size={18} />
      {badge ? (
        <span className="num absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-[6px] bg-action px-1 text-xs font-bold text-on-action">
          <RollingNumber value={String(Math.min(badge, 99))} />
        </span>
      ) : null}
    </>
  );
  const cls = `relative grid h-11 w-11 place-items-center rounded-[10px] border border-line bg-surface text-ink transition-colors duration-150 hover:border-black/25 ${className}`;
  return href ? (
    <Link href={href} aria-label={label} className={cls} data-cart-target={cartTarget || undefined}>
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
          aria-current={active(l.href) ? "page" : undefined}
          className={`relative py-2 text-[15px] transition-colors duration-150 hover:text-ink ${active(l.href) ? "font-semibold text-ink after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-ink" : "font-medium text-muted-2"}`}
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
      style={{ viewTransitionName: "site-header" }}
      className={`sticky top-0 z-40 border-b border-line bg-ground ${mobileHome ? "" : "hidden md:block"}`}
    >
      <div className="mx-auto flex h-[64px] max-w-[1440px] items-center justify-between px-4 md:h-[76px] md:px-8">
        <Logo />
        <Suspense fallback={<span />}>
          <NavLinks />
        </Suspense>
        <div className="flex items-center gap-2 md:gap-3">
          <Link
            href="/?focus=search"
            className="hidden h-11 items-center gap-2.5 rounded-[10px] border border-line bg-surface pl-3.5 pr-2.5 text-sm font-medium text-muted-2 transition-colors duration-150 hover:border-black/25 xl:flex"
          >
            <Icon name="search" size={18} className="text-muted-2" />
            <span className="w-[190px] whitespace-nowrap">Search phones, laptops…</span>
            <kbd className="rounded-[6px] border border-line px-1.5 py-0.5 font-sans text-xs font-semibold text-muted-2">⌘K</kbd>
          </Link>
          <IconButton icon="heart" label={`Saved, ${slugs.length} ${slugs.length === 1 ? "item" : "items"}`} href="/?cat=saved" badge={slugs.length} className="hidden sm:grid" />
          <IconButton icon="cart" label={`Cart, ${count} ${count === 1 ? "item" : "items"}`} href="/cart" badge={count} cartTarget />
          <AccountButton />
        </div>
      </div>
    </header>
  );
}

/** Account when signed in, sign-in otherwise. Plain until the stored session is read, so hydration matches. */
function AccountButton() {
  const session = useSession();
  const ready = useIsClient();
  const signedIn = ready && !!session;
  return <IconButton icon="user" label={signedIn ? "Your account" : "Sign in"} href={signedIn ? "/account" : "/sign-in"} className="hidden sm:grid" />;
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
    <div style={{ viewTransitionName: "mobile-bar" }} className="sticky top-0 z-40 flex items-center gap-3 border-b border-line bg-ground px-4 py-2.5 md:hidden">
      {back && (
        <button
          type="button"
          aria-label="Go back"
          onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
          className="grid h-11 w-11 place-items-center rounded-[10px] border border-line bg-surface"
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
    <footer className="mt-auto border-t border-line bg-surface text-ink">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-7 md:flex-row md:items-center md:justify-between md:px-8">
        <div className="flex items-center gap-2.5">
          <span className="font-display text-xl font-bold tracking-[-0.03em]">volt.</span>
          <span className="text-sm font-medium text-muted-2">Phones, laptops and repairs, checked in our own lab.</span>
        </div>
        <div className="flex flex-wrap gap-x-7 gap-y-2 text-sm font-semibold text-ink-2">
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
  const session = useSession();
  const signedIn = useIsClient() && !!session;
  const saved = pathname === "/" && params.get("cat") === "saved";
  const tabs: { label: string; icon: IconName; href: string; on: boolean; badge?: number }[] = [
    { label: "Shop", icon: "compass", href: "/", on: pathname === "/" && !saved },
    { label: "Saved", icon: "heart", href: "/?cat=saved", on: saved },
    { label: "Repairs", icon: "wrench", href: "/repairs", on: pathname.startsWith("/repairs") },
    { label: "Cart", icon: "cart", href: "/cart", on: pathname === "/cart", badge: count },
    { label: signedIn ? "Account" : "Sign in", icon: "user", href: signedIn ? "/account" : "/sign-in", on: pathname === "/account" || pathname === "/sign-in" },
  ];
  return (
    <nav
      aria-label="Tabs"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {tabs.map((t) => (
        <Link
          key={t.label}
          href={t.href}
          aria-current={t.on ? "page" : undefined}
          data-cart-target={t.label === "Cart" || undefined}
          className={`relative flex h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors duration-150 ${t.on ? "text-ink" : "text-muted-2"}`}
        >
          {t.on && <span className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-ink" />}
          <span className="relative">
            <Icon name={t.icon} size={20} strokeWidth={t.on ? 2.2 : 1.8} />
            {t.badge ? (
              <span className="num absolute -right-2.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-[6px] bg-action px-1 text-xs font-bold text-on-action">
                {t.badge}
              </span>
            ) : null}
          </span>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

/** Fixed bottom action bar for phones (buy, check out, place order). */
export function MobileActionBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 md:hidden">
      {children}
    </div>
  );
}
