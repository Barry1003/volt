"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { useSession } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { complaintText, SOCIALS, whatsappLink } from "@/lib/store";
import { useContact } from "@/lib/store-info";
import { localPhone } from "@/lib/validate";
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
  { label: "Explore", href: "/shop" },
  { label: "Phones", href: "/shop?cat=phones" },
  { label: "Laptops", href: "/shop?cat=laptops" },
  { label: "Repairs", href: "/repairs" },
  { label: "Deals", href: "/shop?cat=deals" },
];

function NavLinks() {
  const pathname = usePathname();
  const params = useSearchParams();
  const cat = params.get("cat");
  const active = (href: string) => {
    if (href === "/repairs") return pathname.startsWith("/repairs");
    if (href.startsWith("/product")) return false;
    if (pathname.startsWith("/product")) return false;
    if (pathname !== "/shop") return false;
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
        if (pathname === "/shop") window.dispatchEvent(new Event(SEARCH_EVENT));
        else router.push("/shop?focus=search");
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
            href="/shop?focus=search"
            className="hidden h-11 items-center gap-2.5 rounded-[10px] border border-line bg-surface pl-3.5 pr-2.5 text-sm font-medium text-muted-2 transition-colors duration-150 hover:border-black/25 xl:flex"
          >
            <Icon name="search" size={18} className="text-muted-2" />
            <span className="w-[190px] whitespace-nowrap">Search phones, laptops…</span>
            <kbd className="rounded-[6px] border border-line px-1.5 py-0.5 font-sans text-xs font-semibold text-muted-2">⌘K</kbd>
          </Link>
          <IconButton icon="heart" label={`Saved, ${slugs.length} ${slugs.length === 1 ? "item" : "items"}`} href="/shop?cat=saved" badge={slugs.length} className="hidden sm:grid" />
          <IconButton icon="cart" label={`Cart, ${count} ${count === 1 ? "item" : "items"}`} href="/cart" badge={count} cartTarget />
          <AccountButton />
        </div>
      </div>
    </header>
  );
}

/** Account when signed in, sign-in otherwise (sign-in until the session has loaded). */
function AccountButton() {
  const { user } = useSession();
  const signedIn = !!user;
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
          onClick={() => (window.history.length > 1 ? router.back() : router.push("/shop"))}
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

const ROOM = { tabs: "pb-24", action: "pb-28", both: "pb-56" } as const;

/** Site footer. On phones it leaves room for what is fixed below it: the tab bar, an action bar, or both. */
export function Footer({ room = "tabs" }: { room?: keyof typeof ROOM }) {
  const c = useContact();
  const socials = SOCIALS.filter((s) => c[s.key]);
  // Black footer: white text at three strengths; lime only on the logo mark.
  const head = "text-[13px] font-bold text-white/50";
  const link = "flex min-h-11 items-center text-[15px] font-semibold text-white/80 transition-colors duration-150 hover:text-white md:min-h-9";
  return (
    <footer className="mt-auto bg-ink text-white [&_:focus-visible]:outline-white">
      <div className={`mx-auto flex max-w-[1440px] flex-col gap-8 px-4 pt-8 md:px-8 md:pb-10 md:pt-10 ${ROOM[room]}`}>
        <div className="flex flex-col gap-1.5">
          <span className="flex items-center gap-2">
            <span className="grid h-[26px] w-[26px] place-items-center rounded-[8px] bg-action text-on-action">
              <Icon name="bolt" size={14} />
            </span>
            <span className="font-display text-xl font-bold tracking-[-0.03em]">volt.</span>
          </span>
          <span className="max-w-[320px] text-[15px] text-white/70">Phones, laptops and repairs, checked in our own lab.</span>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-7 md:grid-cols-4">
          <nav aria-label="Shop" className="flex flex-col">
            <h2 className={`${head} pb-1`}>Shop</h2>
            <Link href="/shop" className={link}>Phones and laptops</Link>
            <Link href="/shop?cat=saved" className={link}>Saved</Link>
            <Link href="/repairs" className={link}>Repairs</Link>
            <Link href="/account" className={link}>Your orders</Link>
          </nav>
          <div className="flex flex-col">
            <h2 className={`${head} pb-1`}>Help</h2>
            {c.whatsapp && (
              <a href={whatsappLink(c.whatsapp, complaintText())} target="_blank" rel="noopener noreferrer" className={link}>
                Chat on WhatsApp
              </a>
            )}
            {c.phone && (
              <a href={`tel:${c.phone}`} className={`${link} num`}>
                Call {localPhone(c.phone)}
              </a>
            )}
            {c.email && (
              <a href={`mailto:${c.email}`} className={`${link} break-all`}>
                {c.email}
              </a>
            )}
            {!c.whatsapp && !c.phone && !c.email && <p className="pt-2 text-[15px] text-white/70">Visit the store and ask for help at the counter.</p>}
          </div>
          <div className="flex flex-col">
            <h2 className={`${head} pb-1`}>Visit</h2>
            {c.address && <p className="pt-2.5 text-[15px] font-semibold text-white/80 md:pt-1.5">{c.address}</p>}
            <p className="pt-1 text-[13px] text-white/50">Pickups and walk-in repairs</p>
          </div>
          {socials.length > 0 && (
            <div className="flex flex-col">
              <h2 className={`${head} pb-1`}>Follow</h2>
              {socials.map((s) => (
                <a key={s.key} href={s.url(c[s.key]!)} target="_blank" rel="noopener noreferrer" className={link}>
                  {s.label}
                </a>
              ))}
            </div>
          )}
        </div>
        <p className="border-t border-white/10 pt-5 text-[13px] text-white/50">© {new Date().getFullYear()} volt.</p>
      </div>
    </footer>
  );
}

/** Where a complaint goes: a WhatsApp chat with the order number typed in, or a call if there's no WhatsApp. null if neither is set. */
export function useHelpHref(ref?: string, kind: "order" | "repair" = "order") {
  const c = useContact();
  if (c.whatsapp) return { href: whatsappLink(c.whatsapp, complaintText(ref, kind)), external: true, via: "Chat with us on WhatsApp" };
  if (c.phone) return { href: `tel:${c.phone}`, external: false, via: `Call us on ${localPhone(c.phone)}` };
  return null;
}

/** "Problem with this order?" opens a WhatsApp chat with the store, the order number typed in. Calls instead if there's no WhatsApp. */
/** `inCard` drops its own card so it can sit inside one. */
export function HelpLink({ orderId, kind = "order", inCard = false, className = "" }: { orderId?: string; kind?: "order" | "repair"; inCard?: boolean; className?: string }) {
  const help = useHelpHref(orderId, kind);
  if (!help) return null;
  return (
    <a
      href={help.href}
      {...(help.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`flex w-full items-center gap-3 ${inCard ? "min-h-11 border-t border-line pt-3.5" : "card px-4 py-3.5 transition hover:border-ink/20"} ${className}`}
    >
      <Icon name={help.external ? "chat" : "call"} size={18} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[15px] font-bold">{orderId ? `Problem with this ${kind === "repair" ? "repair" : "order"}?` : "Need help?"}</span>
        <span className="text-[13px] text-muted">{help.via}</span>
      </span>
      <Icon name="right" size={16} className="text-muted-2" />
    </a>
  );
}

/** Phone tab bar, fixed to the bottom of every main page. */
export function MobileTabBar() {
  return (
    <Suspense fallback={null}>
      <TabBar />
    </Suspense>
  );
}

function TabBar() {
  const pathname = usePathname();
  const params = useSearchParams();
  const { count } = useCart();
  const { user } = useSession();
  const signedIn = !!user;
  const saved = pathname === "/shop" && params.get("cat") === "saved";
  const tabs: { label: string; icon: IconName; href: string; on: boolean; badge?: number }[] = [
    { label: "Shop", icon: "compass", href: "/shop", on: pathname === "/shop" && !saved },
    { label: "Saved", icon: "heart", href: "/shop?cat=saved", on: saved },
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

/** Fixed bottom action bar for phones (buy, check out, place order). `aboveTabs` sits it on top of the tab bar. */
export function MobileActionBar({ children, aboveTabs = false }: { children: React.ReactNode; aboveTabs?: boolean }) {
  return (
    <div
      className={`fixed inset-x-0 z-40 border-t border-line bg-surface px-4 pt-3 md:hidden ${aboveTabs ? "bottom-[calc(57px+env(safe-area-inset-bottom))] pb-3" : "bottom-0 pb-[max(16px,env(safe-area-inset-bottom))]"}`}
    >
      {children}
    </div>
  );
}
