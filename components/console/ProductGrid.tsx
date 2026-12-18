"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { PriceEditor } from "@/components/console/PriceEditor";
import { PublishSwitch } from "@/components/console/StockButtons";
import { Badge } from "@/components/console/StatusTag";
import { MoreMenu, compactNaira } from "@/components/console/ui";

export type ProductCard = {
  slug: string;
  name: string;
  brand: string;
  kind: string;
  condition: string;
  photo: string;
  photoCount: number;
  published: boolean;
  custom: boolean;
  tags: string[];
  variants: number;
  basePrice: number;
  baseOld: number;
  price: number;
  old: number;
  priceRange: [number, number];
  tracked: boolean;
  listed: number;
  lab: number;
  reserved: number;
  sold: number;
};

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

/** Search box, two filters and the product cards (Shadcnblocks "Product List 2" layout). */
export function ProductGrid({ products, low }: { products: ProductCard[]; low: number }) {
  const [q, setQ] = useState("");
  const [show, setShow] = useState("all");
  const [stock, setStock] = useState("all");
  const shown = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return products.filter((p) => {
      const hay = `${p.name} ${p.brand} ${p.slug} ${p.kind} ${p.condition}`.toLowerCase();
      if (!words.every((w) => hay.includes(w))) return false;
      if (show === "on" && !p.published) return false;
      if (show === "off" && p.published) return false;
      if (show === "phone" && p.kind !== "phone") return false;
      if (show === "laptop" && p.kind !== "laptop") return false;
      if (stock === "low" && !(p.tracked && p.listed <= low)) return false;
      if (stock === "ok" && !(p.tracked && p.listed > low)) return false;
      if (stock === "untracked" && p.tracked) return false;
      return true;
    });
  }, [products, q, show, stock, low]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search products</span>
          <Icon name="search" size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" className="input h-11 w-full pl-10" type="search" />
        </label>
        <div className="flex gap-3">
          <FilterSelect label="Which products" value={show} onChange={setShow} options={[["all", "All products"], ["on", "On sale"], ["off", "Off sale"], ["phone", "Phones"], ["laptop", "Laptops"]]} />
          <FilterSelect label="Stock" icon value={stock} onChange={setStock} options={[["all", "All stock"], ["low", "Running low"], ["ok", "In stock"], ["untracked", "Not counted"]]} />
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="card px-6 py-14 text-center text-sm text-muted">No products match. Try another word or filter.</p>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((p) => (
            <li key={p.slug}>
              <Card p={p} low={low} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FilterSelect({ label, value, onChange, options, icon }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][]; icon?: boolean }) {
  return (
    <label className="relative flex-1 sm:flex-none">
      <span className="sr-only">{label}</span>
      {icon && <Icon name="sliders" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />}
      <select value={value} onChange={(e) => onChange(e.target.value)} className={`input h-11 w-full appearance-none pr-9 sm:w-44 ${icon ? "pl-9" : ""}`}>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
      <Icon name="down" size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
    </label>
  );
}

function Card({ p, low }: { p: ProductCard; low: number }) {
  const isLow = p.tracked && p.listed <= low;
  const level = !p.tracked ? "Not counted" : isLow ? "Low" : "High";
  // The bar fills at ten units on sale; under the low mark it turns red.
  const fill = p.tracked ? Math.min(p.listed / 10, 1) * 100 : 0;
  const shownTags = p.tags.slice(0, 2);
  const more = p.tags.length - shownTags.length;
  const [lo, hi] = p.priceRange;
  return (
    <article className="card flex h-full flex-col gap-5 p-4 lg:p-5">
      <div className="flex items-start gap-3.5">
        <Link href={`/console/products/${p.slug}`} className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white ring-1 ring-line">
          <Image src={p.photo} alt="" fill sizes="56px" className="object-contain p-1" />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex min-w-0 flex-col gap-1">
            <Link href={`/console/products/${p.slug}`} className="truncate text-base font-semibold hover:underline">
              {p.name}
            </Link>
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate font-mono text-xs uppercase text-muted">{p.slug}</span>
              {p.published ? <Badge tone="success">On sale</Badge> : <Badge tone="neutral">Off sale</Badge>}
            </span>
          </div>
          <span className="flex flex-wrap gap-1.5">
            {shownTags.map((t) => (
              <span key={t} className="rounded-md bg-action px-2 py-0.5 text-xs font-semibold text-on-action">
                {t}
              </span>
            ))}
            {more > 0 && <span className="rounded-md bg-action px-2 py-0.5 text-xs font-semibold text-on-action">+{more}</span>}
          </span>
        </div>
        <MoreMenu
          label={`${p.name} options`}
          items={[
            { href: `/console/products/${p.slug}`, label: "View details" },
            { href: `/console/products/${p.slug}/edit`, label: "Edit photos, prices and specs" },
            { href: `/console/units?add=1&product=${p.slug}`, label: "Add a unit" },
            { href: `/product/${p.slug}`, label: "See it in the shop" },
          ]}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="text-xs text-muted">Price</span>
          <span className="num whitespace-nowrap text-base font-medium" title={`${naira(lo)} to ${naira(hi)}`}>
            {lo === hi ? naira(lo) : `${compactNaira(lo)} – ${compactNaira(hi)}`}
          </span>
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-xs text-muted">Listed at</span>
          <PriceEditor slug={p.slug} basePrice={p.basePrice} baseOld={p.baseOld} currentPrice={p.price} currentOld={p.old} />
        </div>
      </div>

      <div className="mt-auto flex flex-col gap-3 border-t border-line pt-4">
        <div className="flex items-center gap-3 text-sm">
          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2">
            {p.tracked ? (
              <Link href={`/console/units?status=listed&product=${p.slug}`} className="num font-medium hover:underline">
                {p.listed} on sale
              </Link>
            ) : (
              <Link href={`/console/units?add=1&product=${p.slug}`} className="font-medium hover:underline">
                Add first unit
              </Link>
            )}
            <span className={isLow ? "text-danger" : "text-muted"}>· {level}</span>
          </span>
          <span className="whitespace-nowrap text-muted">Variants ({p.variants})</span>
          <Link href={`/console/products/${p.slug}/edit`} className="btn btn-outline min-h-9 px-4">
            Edit
          </Link>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-plate" aria-hidden="true">
          <span className={`block h-full rounded-full ${isLow ? "bg-danger" : "bg-success"}`} style={{ width: `${fill}%` }} />
        </div>
        <div className="flex items-center justify-between text-xs text-muted">
          <span className="num">
            {p.tracked ? `${p.lab} in the lab · ${p.reserved} reserved · ${p.sold} sold` : "Sells without a limit until counted"}
          </span>
          <PublishSwitch slug={p.slug} name={p.name} published={p.published} />
        </div>
      </div>
    </article>
  );
}
