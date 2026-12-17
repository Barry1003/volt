"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, ViewTransition } from "react";
import { Footer, IconButton, MobileActionBar, MobileBar, SiteHeader } from "@/components/chrome";
import { Icon, IconName } from "@/components/icons";
import { ProductCard } from "@/components/ProductCard";
import { ReviewSection } from "@/components/ReviewSection";
import { RollingNumber } from "@/components/RollingNumber";
import { Spin360 } from "@/components/Spin360";
import { useCart } from "@/lib/cart";
import { useRecentlyViewed } from "@/lib/recently-viewed";
import { useFees } from "@/lib/store-info";
import { anatomyImage, careFor, conditionLabel, details, getProduct, grades, gradesFor, naira, products, storagesFor } from "@/lib/data";
import { conditionTag } from "@/components/ProductCard";
import { flyToCart } from "@/lib/motion";
import { useWishlist } from "@/lib/wishlist";
import { inStock, type Stock, stockKey } from "@/lib/units";
import { shortDate } from "@/lib/dates";

/** Same photo, framed four ways: full view plus three close-ups. */
const views = [
  { scale: 1, origin: "50% 50%" },
  { scale: 2.2, origin: "22% 18%" },
  { scale: 2, origin: "78% 35%" },
  { scale: 1.8, origin: "50% 85%" },
];

/** stock is null when the product isn't tracked by unit (or accounts are off): it then shows as in stock. */
export function ProductView({ slug, stock, onSale = true, priceOverride }: { slug: string; stock: Stock | null; onSale?: boolean; priceOverride?: { price: number; old: number } }) {
  const p = getProduct(slug)!;
  const d = details[slug];
  const router = useRouter();
  const { add, count, openDrawer } = useCart();
  const fees = useFees();
  const { has, toggle } = useWishlist();
  const saved = has(p.slug);
  const { slugs: viewedSlugs, add: trackView } = useRecentlyViewed();
  useEffect(() => { trackView(slug); }, [slug, trackView]);
  const offered = gradesFor(p.condition);
  const [shared, setShared] = useState(false);
  const galleryRef = useRef<HTMLDivElement>(null);
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${p.name} on volt.`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShared(true);
      setTimeout(() => setShared(false), 1600);
    } catch {
      /* cancelled or blocked */
    }
  };

  const effectivePrice = priceOverride?.price ?? p.price;
  const effectiveOld = priceOverride?.old ?? p.old;
  const base = p.condition === "NEW" ? effectivePrice - grades[0].delta : effectivePrice;
  const [grade, setGrade] = useState<(typeof grades)[number]["id"]>(p.condition === "NEW" ? "new" : "excellent");
  const [color, setColor] = useState(0);
  const storages = storagesFor(p);
  const [storage, setStorage] = useState(storages[0].id);
  const [care, setCare] = useState(false);
  const [qty, setQty] = useState(1);
  const [view, setView] = useState(0);
  const [showGrades, setShowGrades] = useState(false);
  const [hint, setHint] = useState(true);

  const g = grades.find((x) => x.id === grade)!;
  const sDelta = storages.find((s) => s.id === storage)!.delta;
  const price = base + g.delta + sDelta;
  const old = effectiveOld + sDelta;
  const careFee = careFor(p.kind);
  const pick = { grade, storage, color: p.colors[color].name };
  // How many can be bought for this choice: null means no limit (not tracked).
  const left = !onSale ? 0 : stock ? inStock(stock, pick) : null;
  const maxQty = Math.min(9, left ?? 9);
  const qtyNow = Math.max(1, Math.min(qty, maxQty));
  const canBuy = left !== 0;
  const battery = stock?.battery[stockKey(pick)];
  const lineTotal = (price + (care ? careFee : 0)) * qtyNow;

  const item = () => ({
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    kind: p.kind,
    variant: `${p.colors[color].name} · ${storage}`,
    grade: g.label,
    price,
    image: p.image,
    care,
    qty: qtyNow,
  });

  const addWithFlight = () => {
    if (!canBuy) return;
    add(item(), { silent: true });
    flyToCart(galleryRef.current?.querySelector("img")?.parentElement ?? galleryRef.current, openDrawer);
  };

  const related = [...products]
    .filter((x) => x.slug !== p.slug)
    .sort((a, b) => {
      const kindA = a.kind === p.kind ? 0 : 1;
      const kindB = b.kind === p.kind ? 0 : 1;
      if (kindA !== kindB) return kindA - kindB;
      const brandA = a.brand === p.brand ? 0 : 1;
      const brandB = b.brand === p.brand ? 0 : 1;
      if (brandA !== brandB) return brandA - brandB;
      return Math.abs(a.price - p.price) - Math.abs(b.price - p.price);
    })
    .slice(0, 4);
  const recentlyViewed = viewedSlugs.filter((s) => s !== slug).map(getProduct).filter(Boolean).slice(0, 4);

  return (
    <>
      <SiteHeader />
      <MobileBar
        right={
          <>
            <IconButton icon="share" label={shared ? "Link copied" : "Share"} onClick={share} />
            <IconButton icon="heart" label={saved ? "Remove from saved" : "Save"} onClick={() => toggle(p.slug)} className={saved ? "!text-[#e0245e]" : ""} />
            <IconButton icon="cart" label="Cart" href="/cart" badge={count} />
          </>
        }
      />
      <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-4 pb-36 pt-2 md:gap-14 md:px-8 md:pb-20 md:pt-6">
        <nav aria-label="Breadcrumb" className="hidden items-center gap-2 text-[13px] font-medium text-muted-2 md:flex">
          <Link href="/" className="hover:text-ink">Explore</Link>/
          <Link href={`/?cat=${p.kind === "phone" ? "phones" : "laptops"}`} className="hover:text-ink">
            {p.kind === "phone" ? "Phones" : "Laptops"}
          </Link>
          /<span>{p.brand}</span>/<span className="font-bold text-ink">{p.name}</span>
        </nav>

        <div className="flex flex-col gap-6 lg:flex-row lg:gap-10">
          {/* Gallery */}
          <div className="flex min-w-0 flex-1 flex-col gap-3 md:gap-3.5">
            <div ref={galleryRef} className="relative h-[330px] overflow-hidden rounded-[24px] border border-line bg-plate md:h-[620px]">
              <ViewTransition name={`photo-${p.slug}`} share="product-photo">
              <div className="absolute inset-0">
              <Spin360
                key={p.slug}
                image={p.image}
                frames={p.frames}
                alt={p.name}
                zoom={views[view]}
                priority
                onDragStateChange={(d) => d && setHint(false)}
              />
              </div>
              </ViewTransition>
              <span className={`tag absolute left-3.5 top-3.5 md:left-5 md:top-5 ${conditionTag[g.id === "new" ? "NEW" : p.condition]}`}>
                {g.label === "Brand new" ? "Brand new" : `${conditionLabel[p.condition]} · ${g.label}`}
              </span>
              <div className="absolute right-5 top-5 hidden gap-2 md:flex">
                <IconButton icon="share" label={shared ? "Link copied" : "Share"} onClick={share} className="!bg-white" />
                <IconButton icon="heart" label={saved ? "Remove from saved" : "Save"} onClick={() => toggle(p.slug)} className={`!bg-white ${saved ? "!text-[#e0245e]" : ""}`} />
              </div>
              <span
                className={`pointer-events-none absolute bottom-3.5 right-3.5 flex items-center gap-2 rounded-[8px] border border-line bg-surface px-3 py-2 text-[13px] font-semibold transition-opacity duration-200 md:bottom-5 md:left-1/2 md:right-auto md:-translate-x-1/2 ${hint ? "opacity-100" : "opacity-0"}`}
              >
                <Icon name="rotate" size={16} />
                <span className="hidden md:inline">Drag to rotate · 360°</span>
                <span className="md:hidden">Drag to rotate</span>
              </span>
            </div>
            <div className="flex justify-center gap-1.5 md:hidden">
              {views.map((_, k) => (
                <button key={k} aria-label={`View ${k + 1}`} aria-current={k === view} onClick={() => setView(k)} className="grid h-11 w-8 place-items-center">
                  <span className={`h-1.5 w-5 origin-center rounded-full transition-[transform,background-color] duration-200 ${k === view ? "scale-x-100 bg-ink" : "scale-x-[.3] bg-ink/25"}`} />
                </button>
              ))}
            </div>
            <div className="hidden gap-3 md:flex">
              {views.map((v, k) => (
                <button
                  key={k}
                  onClick={() => setView(k)}
                  aria-label={`Show view ${k + 1}`}
                  aria-current={k === view}
                  className={`relative h-28 flex-1 overflow-hidden rounded-[10px] bg-plate transition-shadow duration-150 ${k === view ? "ring-2 ring-ink" : "ring-1 ring-line hover:ring-black/25"}`}
                >
                  <Image src={p.image} alt="" fill sizes="160px" className="object-contain p-2" style={{ transform: `scale(${v.scale})`, transformOrigin: v.origin }} />
                </button>
              ))}
              <a href="#in-the-box" className="flex h-28 flex-1 flex-col items-center justify-center gap-1.5 rounded-[10px] bg-surface text-[13px] font-semibold ring-1 ring-line">
                <Icon name="box" size={22} />
                In the box
              </a>
            </div>
          </div>

          {/* Buy panel */}
          <div className="flex w-full flex-col gap-6 lg:w-[516px] lg:shrink-0">
            <div className="flex flex-col gap-2 md:gap-2.5">
              <div className="flex items-center gap-2.5">
                <span className="label">{p.brand}</span>
                <StockNote left={left} onSale={onSale} />
              </div>
              <h1 className="font-display text-[28px] font-bold tracking-[-0.03em] md:text-[40px]">{p.name}</h1>
              <p className="text-sm font-medium text-muted md:text-[15px]">
                {storage} · {p.colors[color].name} · {p.kind === "phone" ? "Unlocked, works on all networks" : p.specs.split(" · ").slice(0, 2).join(" · ")}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <RollingNumber value={naira(price)} className="num font-display text-2xl font-bold md:text-[32px]" />
                <span className="num text-sm font-medium text-faint line-through md:text-base">{naira(old)}</span>
                {old > price && <span className="num tag bg-ink text-white">You save {naira(old - price)}</span>}
              </div>
            </div>
            <hr className="border-black/[0.08]" />

            <fieldset className="flex flex-col gap-3" aria-label="Condition">
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-bold">Condition</span>
                <button type="button" onClick={() => setShowGrades((v) => !v)} className="text-[13px] font-bold text-accent">
                  {showGrades ? "Hide grade guide" : "What the grades mean"}
                </button>
              </div>
              <div className={`grid gap-2 md:gap-2.5 ${offered.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
                {offered.map((x) => (
                  <button key={x.id} type="button" aria-pressed={grade === x.id} onClick={() => setGrade(x.id)} className="option flex flex-col gap-1 p-3 md:p-3.5">
                    <span className="text-sm font-bold">{x.label}</span>
                    <span className="num font-display text-[13px] font-semibold md:text-[15px]">{naira(base + x.delta + sDelta)}</span>
                    <span className="hidden text-xs font-medium leading-[17px] text-muted md:block">{x.note}</span>
                  </button>
                ))}
              </div>
              <p className="text-[13px] font-medium text-muted md:hidden">
                {g.note}. {g.warranty}.
              </p>
              {showGrades && (
                <div className="animate-fade-up rounded-[10px] bg-surface p-4 text-[15px] leading-6 text-ink-2 ring-1 ring-line">
                  Every device passes our 40-point lab check. <b>Brand new</b> is sealed with the maker’s warranty. <b>Excellent</b> looks
                  new and keeps 90% or more battery health. <b>Good</b> has light marks you’ll only see up close and 85% or more battery
                  health. Used devices carry our own 6-month warranty.
                </div>
              )}
            </fieldset>

            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 text-[15px] font-bold">
                Colour <span className="font-medium text-muted">· {p.colors[color].name}</span>
              </legend>
              <div className="flex gap-3" role="radiogroup" aria-label="Colour">
                {p.colors.map((c, k) => (
                  <button
                    key={c.name}
                    type="button"
                    role="radio"
                    aria-checked={k === color}
                    aria-label={c.name}
                    onClick={() => setColor(k)}
                    className={`grid h-11 w-11 place-items-center rounded-full border transition-colors duration-150 ${k === color ? "border-2 border-ink" : "border-black/10 hover:border-black/30"}`}
                  >
                    <span className="h-[30px] w-[30px] rounded-full border border-black/10" style={{ background: c.hex }} />
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 text-[15px] font-bold">Storage</legend>
              <div className="grid grid-cols-3 gap-2 md:gap-2.5">
                {storages.map((s, k) => (
                  <button key={s.id} type="button" aria-pressed={storage === s.id} onClick={() => setStorage(s.id)} className="option flex flex-col items-center gap-0.5 py-3">
                    <span className="text-[15px] font-bold">{s.id}</span>
                    <span className="num text-xs font-medium text-muted">{k === 0 ? "Included" : `+ ${naira(s.delta)}`}</span>
                  </button>
                ))}
              </div>
            </fieldset>

            {price >= 200000 && (
              <div className="flex items-center gap-3 rounded-[10px] border border-line bg-surface px-4 py-3">
                <Icon name="card" size={18} className="shrink-0 text-muted-2" />
                <p className="text-[13px] font-medium text-ink-2">
                  Or pay <span className="font-bold text-ink">{naira(Math.ceil(price / 3))}/month</span> for 3 months at checkout
                </p>
              </div>
            )}

            <label className={`flex cursor-pointer gap-3.5 rounded-[10px] border bg-surface p-4 transition-[border-color,box-shadow] duration-150 ${care ? "border-ink ring-1 ring-ink" : "border-line hover:border-black/25"}`}>
              <input type="checkbox" checked={care} onChange={(e) => setCare(e.target.checked)} className="peer sr-only" />
              <span className={`mt-0.5 grid h-[22px] w-[22px] shrink-0 place-items-center rounded-[7px] border-[1.5px] transition ${care ? "border-ink bg-ink text-white" : "border-black/25"}`}>
                {care && <Icon name="check" size={14} strokeWidth={2.6} />}
              </span>
              <span className="flex flex-1 flex-col gap-1">
                <span className="flex justify-between text-[15px] font-bold">
                  Add Volt Care <span className="num">+ {naira(careFee)}</span>
                </span>
                <span className="text-[13px] font-medium leading-[19px] text-muted">
                  12 months of cover for {p.kind === "phone" ? "cracked screens and battery faults" : "screen, keyboard and battery faults"}, fixed in our own repair lab.
                </span>
              </span>
            </label>

            <div className="hidden flex-col gap-2.5 md:flex">
              <div className="flex gap-2.5">
                <Stepper qty={qtyNow} setQty={setQty} max={maxQty} />
                <button onClick={addWithFlight} disabled={!canBuy} className="btn btn-primary flex-1 py-[15px] text-base disabled:opacity-50">
                  <span className="num">{canBuy ? `Add to cart · ${naira(lineTotal)}` : soldOutLabel(onSale)}</span>
                </button>
              </div>
              <button
                disabled={!canBuy}
                onClick={() => {
                  add(item(), { silent: true });
                  router.push("/checkout");
                }}
                className="btn btn-outline py-4 text-[15px] disabled:opacity-50"
              >
                Buy now and pay at checkout
              </button>
            </div>

            <div className="overflow-hidden rounded-[10px] border border-line bg-surface">
              <Row icon="truck" title="Delivered tomorrow if you order by 6pm" sub={fees.standard ? `${naira(fees.standard)} · free over ${naira(fees.freeFrom)}` : "Free"} />
              <Row icon="store" title="Pick up from our store today" sub="Free · ready in 2 hours" border />
            </div>

            <div className="grid grid-cols-3 gap-2 md:gap-2.5">
              {(
                [
                  ["shield", g.id === "new" ? "1-year warranty" : "6-month warranty"],
                  ["ret", "7-day returns"],
                  ["lab", "40-point lab check"],
                ] as [IconName, string][]
              ).map(([icon, t]) => (
                <div key={t} className="flex flex-col gap-2 rounded-[10px] border border-line bg-surface p-3 md:p-3.5">
                  <Icon name={icon} size={20} />
                  <span className="text-xs font-bold md:text-[13px]">{t}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <Anatomy image={anatomyImage[p.slug] ?? p.image} items={d.anatomy} name={p.name} kind={p.kind} />

        <div className="grid gap-4 md:gap-6 lg:grid-cols-3">
          <Panel title="Condition report">
            <p className="-mt-2 mb-1 text-sm font-medium text-muted">
              {stock?.checkedAt ? `Latest lab check ${shortDate(new Date(stock.checkedAt))}` : "Checked by our lab before it ships"}
            </p>
            <Table
              rows={[
                [p.kind === "phone" ? "Battery health" : "Battery", g.id === "new" ? "100%, sealed" : battery ? (battery[0] === battery[1] ? `${battery[0]}%` : `${battery[0]}% to ${battery[1]}%`) : g.id === "excellent" ? "90% or more" : "85% or more"],
                ["Screen", g.id === "good" ? "Two faint scratches, no dead pixels" : "No scratches or dead pixels"],
                ["Body", g.id === "new" ? "Sealed in box" : g.id === "excellent" ? "Two hairline marks on the frame" : "Light marks on the corners"],
                [p.kind === "phone" ? "Face ID, cameras, speakers" : "Keyboard, trackpad, speakers", "All working"],
                [p.kind === "phone" ? "Network" : "Charger", p.kind === "phone" ? "Unlocked, any SIM" : "Original, included"],
              ]}
            />
          </Panel>
          <Panel title="Specifications">
            <Table rows={d.specs} />
          </Panel>
          <Panel title="In the box" id="in-the-box">
            <ul className="flex flex-col gap-3">
              {d.box.map((b) => (
                <li key={b} className="flex items-center gap-3 text-[15px] font-medium">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-ink text-white">
                    <Icon name="check" size={12} strokeWidth={2.6} />
                  </span>
                  {b}
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <ReviewSection slug={slug} />

        {recentlyViewed.length > 0 && (
          <section className="flex flex-col gap-4 md:gap-5">
            <h2 className="font-display text-xl font-bold tracking-[-0.02em] md:text-[28px]">Recently viewed</h2>
            <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-4 md:gap-6 md:overflow-visible md:px-0">
              {recentlyViewed.map((r) => (
                <div key={r!.slug} className="w-[171px] shrink-0 snap-start md:w-auto">
                  <ProductCard product={r!} vtPrefix="recent" />
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="flex flex-col gap-4 md:gap-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold tracking-[-0.02em] md:text-[28px]">You might also like</h2>
            <Link href={`/?cat=${p.kind === "phone" ? "phones" : "laptops"}`} className="text-sm font-bold text-accent">
              See all {p.kind === "phone" ? "phones" : "laptops"} →
            </Link>
          </div>
          <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-4 md:gap-6 md:overflow-visible md:px-0">
            {related.map((r) => (
              <div key={r.slug} className="w-[171px] shrink-0 snap-start md:w-auto">
                <ProductCard product={r} vtPrefix="related" />
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer room="action" />

      <MobileActionBar>
        <div className="flex items-center gap-3">
          <div className="flex flex-col">
            <span className="num font-display text-lg font-bold">{naira(lineTotal)}</span>
            <span className="text-xs font-medium text-muted">
              {g.label} · {storage}
            </span>
          </div>
          <button onClick={addWithFlight} disabled={!canBuy} className="btn btn-primary flex-1 py-[15px] text-base disabled:opacity-50">
            {canBuy ? "Add to cart" : soldOutLabel(onSale)}
          </button>
        </div>
      </MobileActionBar>
    </>
  );
}

const soldOutLabel = (onSale: boolean) => (onSale ? "Sold out in this choice" : "Not on sale");

/** Stock beside the brand: plain "In stock", a count when few are left, or why it can't be bought. */
function StockNote({ left, onSale }: { left: number | null; onSale: boolean }) {
  if (!onSale) return <span className="text-[13px] font-semibold text-muted">Not on sale right now</span>;
  if (left === 0) return <span className="text-[13px] font-semibold text-danger">Sold out in this colour, size and grade</span>;
  return (
    <span className="flex items-center gap-1.5 text-[13px] font-semibold text-success">
      <span className="h-1.5 w-1.5 rounded-full bg-success" />
      {left != null && left <= 3 ? `${left} left` : "In stock"}
    </span>
  );
}

function Stepper({ qty, setQty, max = 9 }: { qty: number; setQty: (n: number) => void; max?: number }) {
  return (
    <div className="flex items-center rounded-[10px] border border-line bg-surface">
      <button aria-label="Decrease quantity" disabled={qty <= 1} onClick={() => setQty(Math.max(1, qty - 1))} className="grid h-11 w-11 place-items-center rounded-[10px] disabled:text-faint">
        <Icon name="minus" size={16} strokeWidth={2} />
      </button>
      <span className="num grid w-7 place-items-center font-display font-semibold" aria-live="polite">
        <RollingNumber value={String(qty)} />
      </span>
      <button aria-label="Increase quantity" disabled={qty >= max} onClick={() => setQty(Math.min(max, qty + 1))} className="grid h-11 w-11 place-items-center rounded-[10px] disabled:text-faint">
        <Icon name="plus" size={16} strokeWidth={2} />
      </button>
    </div>
  );
}

function Row({ icon, title, sub, border }: { icon: IconName; title: string; sub: string; border?: boolean }) {
  return (
    <div className={`flex items-center gap-3.5 px-4 py-3.5 ${border ? "border-t border-black/[0.08]" : ""}`}>
      <Icon name={icon} size={20} />
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-bold">{title}</span>
        <span className="text-[13px] font-medium text-muted">{sub}</span>
      </div>
    </div>
  );
}

function Panel({ title, id, children }: { title: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="card flex scroll-mt-24 flex-col gap-4 px-5 py-6 md:px-7 md:py-7">
      <h2 className="font-display text-xl font-semibold tracking-[-0.02em] md:text-[22px]">{title}</h2>
      {children}
    </section>
  );
}

function Table({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="flex flex-col">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-6 border-t border-line py-3">
          <dt className="text-[15px] font-medium text-muted">{k}</dt>
          {/* keyed by value: when a grade changes a reading, that row gets one short highlight sweep */}
          <dd key={v} className="row-flash text-right text-[15px] font-bold">
            {v}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Anatomy({ image, items, name, kind }: { image: string; items: [string, string][]; name: string; kind: string }) {
  const left = items.slice(0, 3);
  const right = items.slice(3);
  const w = kind === "phone" ? 380 : 560;
  return (
    <section className="relative overflow-hidden rounded-[24px] border border-line bg-surface px-4 pb-6 pt-8 md:px-10 md:pb-12 md:pt-11">
      <div className="flex flex-col items-center gap-2.5 text-center">
        <p className="label">Anatomy</p>
        <h2 className="font-display text-[22px] font-bold leading-tight tracking-[-0.02em] md:text-[34px]">Every part checked before it reaches you</h2>
      </div>
      <div className="relative mt-6 flex items-center justify-center md:mt-10">
        {/* desktop callouts */}
        <ul className="hidden flex-1 flex-col items-end gap-16 lg:flex">
          {left.map(([k, v]) => (
            <Callout key={k} k={k} v={v} side="left" />
          ))}
        </ul>
        <div className="relative h-[260px] w-full max-w-[300px] shrink-0 md:h-[440px]" style={{ maxWidth: w }}>
          <Image src={image} alt={name} fill sizes="560px" className="object-contain drop-shadow-[0_24px_30px_rgba(0,0,0,0.12)]" />
        </div>
        <ul className="hidden flex-1 flex-col gap-16 lg:flex">
          {right.map(([k, v]) => (
            <Callout key={k} k={k} v={v} side="right" />
          ))}
        </ul>
      </div>
      {/* phone and tablet grid */}
      <ul className="relative mt-6 grid grid-cols-2 gap-2 lg:hidden">
        {items.map(([k, v]) => (
          <li key={k} className="rounded-[10px] bg-ground px-3 py-2.5">
            <p className="text-xs font-semibold text-muted-2">{k}</p>
            <p className="text-sm font-bold">{v}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Callout({ k, v, side }: { k: string; v: string; side: "left" | "right" }) {
  const label = (
    <div className="shrink-0 rounded-[10px] bg-ground px-4 py-3">
      <p className="text-xs font-semibold text-muted-2">{k}</p>
      <p className="text-[15px] font-bold">{v}</p>
    </div>
  );
  const line = <span className="draw-line h-px w-16 bg-ink/30 xl:w-28" style={{ "--origin": side === "left" ? "left" : "right" } as React.CSSProperties} />;
  const dot = <span className="h-2 w-2 shrink-0 rounded-full bg-ink ring-4 ring-surface" />;
  return (
    <li className="flex items-center gap-3">
      {side === "left" ? (
        <>
          {label}
          {line}
          {dot}
        </>
      ) : (
        <>
          {dot}
          {line}
          {label}
        </>
      )}
    </li>
  );
}
