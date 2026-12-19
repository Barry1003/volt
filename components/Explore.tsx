"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { conditionLabel, Condition, naira, nairaShort, Product } from "@/lib/data";
import { useWishlist } from "@/lib/wishlist";
import { Footer, MobileTabBar, SEARCH_EVENT, SiteHeader } from "./chrome";
import { ShopHeroCarousel } from "./ShopHeroCarousel";
import { HeroCarousel } from "./HeroCarousel";
import type { HeroSlideView } from "@/lib/hero-config";
import { Icon, IconName } from "./icons";
import { ProductCard } from "./ProductCard";

const categories: { id: string; label: string; icon?: IconName; soon?: boolean }[] = [
  { id: "all", label: "All" },
  { id: "phones", label: "Phones", icon: "phone" },
  { id: "laptops", label: "Laptops", icon: "laptop" },
  { id: "deals", label: "Deals", icon: "tag" },
  { id: "repair", label: "Repair", icon: "wrench" },
  { id: "audio", label: "Audio", icon: "audio", soon: true },
  { id: "wearables", label: "Wearables", icon: "watch", soon: true },
];

const titles: Record<string, string> = { phones: "Phones", laptops: "Laptops", audio: "Audio", wearables: "Wearables", deals: "Deals", saved: "Saved" };
const PAGE = 12;

const PRICE_MIN = 250_000;
const PRICE_MAX = 2_500_000;
/** The products on sale, for the filter lists. */
const Catalogue = createContext<Product[]>([]);
const storages = ["128GB", "256GB", "512GB", "1TB"];
const sorts = [
  { id: "popular", label: "Most popular" },
  { id: "low", label: "Price: low to high" },
  { id: "high", label: "Price: high to low" },
  { id: "saving", label: "Biggest saving" },
];

type Filters = {
  brands: string[];
  min: number;
  max: number;
  condition: Condition | null;
  storage: string[];
};
const emptyFilters: Filters = { brands: [], min: PRICE_MIN, max: PRICE_MAX, condition: null, storage: [] };

/** products: what is on sale, built in and added in the console, with their uploaded photos (lib/catalogue.ts). */
export function Explore({ products, shopHeroSlugs, heroSlides }: { products: Product[]; shopHeroSlugs?: string[]; heroSlides?: HeroSlideView[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const cat = params.get("cat") ?? "all";
  const [q, setQ] = useState("");
  const [f, setF] = useState<Filters>(emptyFilters);
  const [sort, setSort] = useState("popular");
  const [sheet, setSheet] = useState(false);
  const [page, setPage] = useState({ key: "", n: PAGE });
  const mobileSearch = useRef<HTMLInputElement>(null);
  const deskSearch = useRef<HTMLInputElement>(null);
  const { slugs: saved } = useWishlist();

  // Two search boxes share one query; focus whichever is on screen.
  const focusSearch = useCallback(() => {
    const el = [mobileSearch.current, deskSearch.current].find((x) => x && x.offsetParent !== null);
    el?.focus();
  }, []);
  useEffect(() => {
    if (params.get("focus") === "search") focusSearch();
  }, [params, focusSearch]);
  useEffect(() => {
    window.addEventListener(SEARCH_EVENT, focusSearch);
    return () => window.removeEventListener(SEARCH_EVENT, focusSearch);
  }, [focusSearch]);

  const setCat = (id: string) => {
    if (id === "repair") return router.push("/repairs");
    router.replace(id === "all" ? "/shop" : `/shop?cat=${id}`, { scroll: false });
  };

  const list = useMemo(() => {
    let l = products.filter((p) => {
      if (cat === "phones" && p.kind !== "phone") return false;
      if (cat === "laptops" && p.kind !== "laptop") return false;
      if (cat === "audio" || cat === "wearables") return false;
      if (cat === "deals" && (p.old - p.price) / p.old < 0.12) return false;
      if (cat === "saved" && !saved.includes(p.slug)) return false;
      if (q && !`${p.brand} ${p.name} ${p.specs}`.toLowerCase().includes(q.toLowerCase())) return false;
      if (f.brands.length && !f.brands.includes(p.brand)) return false;
      // The ends of the range are open: a product cheaper or dearer than the slider still shows until it is moved.
      if ((f.min > PRICE_MIN && p.price < f.min) || (f.max < PRICE_MAX && p.price > f.max)) return false;
      if (f.condition && p.condition !== f.condition) return false;
      if (f.storage.length && !f.storage.includes(p.storage)) return false;
      return true;
    });
    if (sort === "low") l = [...l].sort((a, b) => a.price - b.price);
    if (sort === "high") l = [...l].sort((a, b) => b.price - a.price);
    if (sort === "saving") l = [...l].sort((a, b) => b.old - b.price - (a.old - a.price));
    return l;
  }, [products, cat, q, f, sort, saved]);

  const activeChips: { label: string; clear: () => void }[] = [
    ...f.brands.map((b) => ({ label: b, clear: () => setF((x) => ({ ...x, brands: x.brands.filter((y) => y !== b) })) })),
    ...(f.condition ? [{ label: conditionLabel[f.condition], clear: () => setF((x) => ({ ...x, condition: null })) }] : []),
    ...f.storage.map((s) => ({ label: s, clear: () => setF((x) => ({ ...x, storage: x.storage.filter((y) => y !== s) })) })),
    ...(f.min !== PRICE_MIN || f.max !== PRICE_MAX
      ? [{ label: `${nairaShort(f.min)}–${nairaShort(f.max)}`, clear: () => setF((x) => ({ ...x, min: PRICE_MIN, max: PRICE_MAX })) }]
      : []),
  ];

  // "Load more" starts over whenever the list itself changes.
  const listKey = JSON.stringify([cat, q, f, sort]);
  const shown = page.key === listKey ? page.n : PAGE;
  const visible = list.slice(0, shown);
  const loadMore = () => setPage({ key: listKey, n: shown + PAGE });

  return (
    <Catalogue.Provider value={products}>
      <SiteHeader mobileHome />
      <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 pb-32 pt-3 md:gap-10 md:px-8 md:pb-20 md:pt-7">
        {/* mobile search */}
        <label className="flex h-12 items-center gap-2.5 rounded-[10px] border border-line bg-surface pl-3.5 pr-1 md:hidden">
          <Icon name="search" size={18} className="text-muted-2" />
          <input
            ref={mobileSearch}
            aria-label="Search phones and laptops"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search phones, laptops…"
            className="min-w-0 flex-1 bg-transparent text-base font-medium outline-none placeholder:text-faint"
          />
          <button type="button" onClick={() => setSheet(true)} aria-label="Open filters" className="grid h-10 w-10 place-items-center rounded-[8px] text-ink">
            <Icon name="sliders" size={16} />
          </button>
        </label>

        {heroSlides ? <HeroCarousel products={products} slides={heroSlides} /> : <ShopHeroCarousel products={products} chosen={shopHeroSlugs ?? []} />}


        {/* Shop header */}
        <section className="flex flex-col gap-4 md:gap-5">
          <div className="flex items-end justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <h1 className="flex items-baseline gap-3 font-display text-[26px] font-bold tracking-[-0.03em] md:text-[40px]">
                {titles[cat] ?? "All gadgets"}
                <span className="num font-sans text-[13px] font-medium tracking-normal text-muted-2 md:text-[15px]">
                  {list.length} {list.length === 1 ? "product" : "products"}
                </span>
              </h1>
            </div>
            <div className="hidden items-center gap-3 md:flex">
              <label className="hidden h-11 items-center gap-2 rounded-[10px] border border-line bg-surface px-3.5 md:flex">
                <Icon name="search" size={16} className="text-muted-2" />
                <input
                  ref={deskSearch}
                  aria-label="Search this list"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search this list"
                  className="w-44 bg-transparent text-sm font-medium outline-none placeholder:text-faint"
                />
              </label>
              <SortSelect sort={sort} setSort={setSort} />
            </div>
          </div>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0 md:gap-2.5">
            {categories.map((c) => (
              <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => setCat(c.id)} className={`chip ${c.soon ? "opacity-60" : ""}`}>
                {c.icon && <Icon name={c.icon} size={16} />}
                {c.label}
                {c.soon && <span className="rounded-[4px] bg-black/[0.06] px-1.5 py-0.5 text-[10px] font-bold text-muted-2">Soon</span>}
              </button>
            ))}
          </div>
          {/* mobile toolbar */}
          <div className="flex items-center gap-2 md:hidden">
            <button type="button" onClick={() => setSheet(true)} className="flex h-11 items-center gap-2 rounded-[10px] border border-line bg-surface px-3.5 text-[14px] font-semibold">
              <Icon name="sliders" size={16} />
              Filters
              {activeChips.length > 0 && (
                <span className="grid h-5 min-w-5 place-items-center rounded-[6px] bg-ink px-1 text-xs text-white">{activeChips.length}</span>
              )}
            </button>
            <SortSelect sort={sort} setSort={setSort} grow />
          </div>
        </section>

        <div className="flex items-start gap-8">
          {/* Sidebar */}
          <aside className="sticky top-[100px] hidden w-[260px] shrink-0 md:block">
            <div className="card flex flex-col gap-6 p-[22px]">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[17px] font-semibold">Filters</h2>
                <button type="button" onClick={() => setF(emptyFilters)} className="text-[13px] font-bold text-accent">
                  Clear all
                </button>
              </div>
              <FilterControls f={f} setF={setF} />
              <Link href="/repairs" className="flex flex-col gap-2.5 rounded-[10px] border border-line p-4 transition-colors duration-150 hover:border-black/25">
                <Icon name="wrench" size={20} />
                <span className="text-sm font-bold leading-5">Device acting up? We fix it in 24 hrs.</span>
                <span className="text-[13px] font-bold text-accent">Book a repair →</span>
              </Link>
            </div>
          </aside>

          {/* Results */}
          <section className="flex min-w-0 flex-1 flex-col gap-4 md:gap-6" aria-live="polite">
            {activeChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="hidden text-[13px] font-medium text-muted-2 md:inline">Showing {list.length} for</span>
                {activeChips.map((c) => (
                  <button key={c.label} onClick={c.clear} className="flex min-h-9 items-center gap-1.5 rounded-[8px] border border-line bg-surface py-1.5 pl-3 pr-2 text-[13px] font-semibold" aria-label={`Remove ${c.label}`}>
                    {c.label} <Icon name="x" size={12} strokeWidth={2.2} className="text-muted-2" />
                  </button>
                ))}
              </div>
            )}

            {list.length === 0 ? (
              <EmptyResults cat={cat} reset={() => { setF(emptyFilters); setQ(""); setCat("all"); }} />
            ) : (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
                {visible.map((p, idx) => (
                  <Fragmented key={p.slug} p={p} idx={idx} />
                ))}
              </div>
            )}

            {list.length > 0 && (
              <div className="flex flex-col items-center gap-3.5 pt-3">
                <p className="num text-[13px] font-medium text-muted-2">
                  You’ve seen {Math.min(shown, list.length)} of {list.length}
                </p>
                <span className="h-[3px] w-[200px] overflow-hidden rounded bg-black/10">
                  <span
                    className="block h-full origin-left bg-ink transition-transform duration-[420ms] ease-[cubic-bezier(.2,.8,.2,1)]"
                    style={{ transform: `scaleX(${Math.min(shown, list.length) / list.length})` }}
                  />
                </span>
                {shown < list.length && (
                  <button onClick={loadMore} className="btn btn-outline mt-1 w-full px-6 py-3.5 text-sm md:w-auto">
                    Load more <Icon name="down" size={16} strokeWidth={2} />
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      </main>
      <Footer />
      <MobileTabBar />
      {sheet && <FilterSheet f={f} setF={setF} count={list.length} close={() => setSheet(false)} />}
    </Catalogue.Provider>
  );
}

/** Renders a card, and slots the repair promo in after the first row. */
function Fragmented({ p, idx }: { p: Product; idx: number }) {
  return (
    <>
      <div className="animate-fade-up" style={{ animationDelay: `${(idx % 6) * 50}ms` }}>
        <ProductCard product={p} priority={idx < 3} />
      </div>
      {idx === 2 && <RepairPromo className="hidden lg:flex" />}
      {idx === 3 && <RepairPromo className="flex lg:hidden" />}
    </>
  );
}

function RepairPromo({ className }: { className: string }) {
  return (
    <div className={`col-span-full gap-4 ${className}`}>
      <Link
        href="/repairs"
        className="group relative flex h-[160px] flex-1 overflow-hidden rounded-[16px] bg-ink p-5 md:h-[240px] md:p-9"
      >
        <div className="relative z-10 flex flex-col gap-2.5 md:gap-3.5">
          <span className="text-[13px] font-semibold text-white/70">Repair lab</span>
          <span className="font-display text-xl font-bold leading-[1.15] tracking-[-0.03em] text-white md:text-[34px]">
            Cracked screen?
            <br />
            Fixed in 24 hours.
          </span>
          <span className="btn btn-primary mt-1 w-fit px-4 text-sm md:px-5">
            Book a repair <Icon name="arrow" size={14} strokeWidth={2} />
          </span>
        </div>
        <div className="absolute -bottom-6 right-[-10px] h-[180px] w-[170px] rotate-[14deg] transition-transform duration-500 group-hover:rotate-[10deg] md:bottom-[-30px] md:right-6 md:h-[290px] md:w-[270px]">
          <Image src="/products/cracked-phone.webp" alt="" fill sizes="270px" className="object-contain" />
        </div>
      </Link>
      <div className="hidden w-[340px] flex-col gap-4 md:flex">
        {(
          [
            ["shield", "90-day warranty", "On every repair & refurb"],
            ["truck", "Free pickup & drop-off", "Within the city, same day"],
          ] as const
        ).map(([icon, t, s]) => (
          <div key={t} className="card flex flex-1 items-center gap-4 px-[22px]">
            <span className="grid h-12 w-12 place-items-center rounded-[10px] border border-line">
              <Icon name={icon} size={22} />
            </span>
            <span className="flex flex-col gap-1">
              <span className="font-display text-[17px] font-semibold">{t}</span>
              <span className="text-[13px] font-medium text-muted-2">{s}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function EmptyResults({ cat, reset }: { cat: string; reset: () => void }) {
  const soon = cat === "audio" || cat === "wearables";
  const savedView = cat === "saved";
  const icon: IconName = soon ? (cat === "audio" ? "audio" : "watch") : savedView ? "heart" : "search";
  const title = soon ? `${titles[cat]} are coming soon` : savedView ? "Nothing saved yet" : "Nothing matches those filters";
  const body = soon
    ? "We’re stocking headphones and watches next. Phones and laptops are in stock now."
    : savedView
      ? "Tap the heart on any phone or laptop to keep it here."
      : "Try removing a filter or widening the price range.";
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-ground">
        <Icon name={icon} size={24} />
      </span>
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      <p className="max-w-sm text-[15px] font-medium text-muted">{body}</p>
      <button onClick={reset} className="btn btn-primary mt-2 px-6 py-3.5 text-sm">
        Show all gadgets
      </button>
    </div>
  );
}

function SortSelect({ sort, setSort, grow }: { sort: string; setSort: (s: string) => void; grow?: boolean }) {
  return (
    <label className={`relative flex h-11 items-center gap-2 rounded-[10px] border border-line bg-surface pl-3.5 pr-3 text-[14px] ${grow ? "flex-1" : ""}`}>
      <span className="hidden font-medium text-muted-2 md:inline">Sort:</span>
      <span className="font-semibold">{sorts.find((s) => s.id === sort)?.label}</span>
      <Icon name="down" size={16} className="ml-auto text-muted-2" />
      <select aria-label="Sort products" value={sort} onChange={(e) => setSort(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0">
        {sorts.map((s) => (
          <option key={s.id} value={s.id}>
            {s.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function FilterControls({ f, setF, chips = false }: { f: Filters; setF: React.Dispatch<React.SetStateAction<Filters>>; chips?: boolean }) {
  const toggle = (key: "brands" | "storage", v: string) =>
    setF((x) => ({ ...x, [key]: x[key].includes(v) ? x[key].filter((y) => y !== v) : [...x[key], v] }));
  const pct = (v: number) => ((v - PRICE_MIN) / (PRICE_MAX - PRICE_MIN)) * 100;
  const all = useContext(Catalogue);
  const brands = Array.from(new Set(all.map((p) => p.brand)));

  return (
    <>
      <fieldset className="flex flex-col gap-3.5">
        <legend className="label mb-3.5">Brand</legend>
        {chips ? (
          <div className="flex flex-wrap gap-2">
            {brands.map((b) => (
              <button key={b} type="button" aria-pressed={f.brands.includes(b)} onClick={() => toggle("brands", b)} className="option px-4 py-2.5 text-sm font-semibold">
                {b}
              </button>
            ))}
          </div>
        ) : (
          brands.map((b) => {
            const on = f.brands.includes(b);
            return (
              <label key={b} className="flex cursor-pointer items-center gap-2.5">
                <input type="checkbox" checked={on} onChange={() => toggle("brands", b)} className="peer sr-only" />
                <span className={`grid h-[18px] w-[18px] place-items-center rounded-md border transition peer-focus-visible:ring-2 peer-focus-visible:ring-ink ${on ? "border-ink bg-ink text-white" : "border-black/25"}`}>
                  {on && <Icon name="check" size={12} strokeWidth={2.6} />}
                </span>
                <span className={`flex-1 text-sm ${on ? "font-bold" : "font-medium text-ink-2"}`}>{b}</span>
                <span className="num text-xs font-medium text-muted-2">{all.filter((p) => p.brand === b).length}</span>
              </label>
            );
          })
        )}
      </fieldset>
      <hr className="border-black/[0.06]" />
      <fieldset className="flex flex-col gap-3.5">
        <legend className="label mb-3.5">Price</legend>
        <div className="relative h-5">
          <span className="absolute inset-x-0 top-2 h-1 rounded bg-black/10" />
          <span className="absolute top-2 h-1 rounded bg-ink" style={{ left: `${pct(f.min)}%`, right: `${100 - pct(f.max)}%` }} />
          <input
            type="range"
            aria-label="Minimum price"
            className="range"
            min={PRICE_MIN}
            max={PRICE_MAX}
            step={50_000}
            value={f.min}
            onChange={(e) => setF((x) => ({ ...x, min: Math.min(+e.target.value, x.max - 100_000) }))}
          />
          <input
            type="range"
            aria-label="Maximum price"
            className="range"
            min={PRICE_MIN}
            max={PRICE_MAX}
            step={50_000}
            value={f.max}
            onChange={(e) => setF((x) => ({ ...x, max: Math.max(+e.target.value, x.min + 100_000) }))}
          />
        </div>
        <div className="flex gap-2.5">
          {(
            [
              ["Min", f.min],
              ["Max", f.max],
            ] as const
          ).map(([l, v]) => (
            <div key={l} className="flex flex-1 flex-col gap-0.5 rounded-[10px] border border-line px-3 py-2">
              <span className="text-xs font-medium text-muted-2">{l}</span>
              <span className="num text-sm font-bold">{chips ? naira(v) : nairaShort(v)}</span>
            </div>
          ))}
        </div>
      </fieldset>
      <hr className="border-black/[0.06]" />
      <fieldset>
        <legend className="label mb-3.5">Condition</legend>
        <div className="flex gap-1 rounded-[10px] bg-black/[0.05] p-1">
          {(["NEW", "UK USED", "REFURBISHED"] as Condition[]).map((c) => {
            const on = f.condition === c;
            return (
              <button
                key={c}
                type="button"
                aria-pressed={on}
                onClick={() => setF((x) => ({ ...x, condition: on ? null : c }))}
                className={`min-h-10 flex-1 rounded-[8px] text-[13px] font-semibold transition-colors duration-150 ${on ? "bg-white text-ink shadow-sm" : "text-muted-2 hover:text-ink"}`}
              >
                {c === "REFURBISHED" && !chips ? "Refurb" : conditionLabel[c]}
              </button>
            );
          })}
        </div>
      </fieldset>
      <hr className="border-black/[0.06]" />
      <fieldset>
        <legend className="label mb-3.5">Storage</legend>
        <div className="flex flex-wrap gap-2">
          {storages.map((s) => {
            const on = f.storage.includes(s);
            return (
              <button
                key={s}
                type="button"
                aria-pressed={on}
                onClick={() => toggle("storage", s)}
                className={`min-h-9 rounded-[8px] border px-3 text-[13px] font-semibold transition-colors duration-150 ${on ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-2 hover:border-black/25"}`}
              >
                {s}
              </button>
            );
          })}
        </div>
      </fieldset>
    </>
  );
}

function FilterSheet({ f, setF, count, close }: { f: Filters; setF: React.Dispatch<React.SetStateAction<Filters>>; count: number; close: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [close]);
  return (
    <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Filters">
      <button aria-label="Close filters" onClick={close} className="absolute inset-0 animate-fade-in bg-ink/55" />
      <div className="absolute inset-x-0 bottom-0 flex max-h-[88vh] animate-slide-up flex-col rounded-t-[16px] bg-white">
        <div className="flex flex-col gap-3 px-5 pt-3">
          <span className="mx-auto h-[5px] w-10 rounded-full bg-black/15" />
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[22px] font-bold">Filters</h2>
            <button onClick={close} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-[10px] border border-line">
              <Icon name="x" size={16} />
            </button>
          </div>
        </div>
        <div className="flex flex-col gap-5 overflow-y-auto px-5 py-4">
          <FilterControls f={f} setF={setF} chips />
        </div>
        <div className="flex gap-2.5 border-t border-black/[0.06] px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-3">
          <button onClick={() => setF(emptyFilters)} className="btn btn-outline px-6 py-4 text-[15px]">
            Reset
          </button>
          <button onClick={close} className="btn btn-primary flex-1 py-4 text-[15px]">
            Show {count} {count === 1 ? "result" : "results"}
          </button>
        </div>
      </div>
    </div>
  );
}
