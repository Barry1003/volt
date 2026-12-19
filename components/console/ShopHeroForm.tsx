"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { saveShopHero } from "@/app/console/settings-actions";
import { MAX_SHOP_HERO_ITEMS } from "@/lib/shop-hero";

type Choice = { slug: string; name: string; brand: string; image: string; kind: string };

export function ShopHeroForm({ initial, products }: { initial: string[]; products: Choice[] }) {
  const available = new Map(products.map((product) => [product.slug, product]));
  const [slugs, setSlugs] = useState(initial.filter((slug) => available.has(slug)));
  const [choice, setChoice] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const remaining = products.filter((product) => !slugs.includes(product.slug));

  const change = (next: string[]) => { setSlugs(next); setSaved(false); setError(""); };
  const move = (index: number, shift: number) => {
    const next = [...slugs];
    [next[index], next[index + shift]] = [next[index + shift], next[index]];
    change(next);
  };

  return (
    <div className="flex flex-col gap-4">
      <ol className="flex flex-col gap-2">
        {slugs.map((slug, index) => {
          const product = available.get(slug);
          if (!product) return null;
          return (
            <li key={slug} className="flex items-center gap-3 rounded-[12px] border border-line bg-surface p-2.5">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ground text-xs font-bold text-muted">{index + 1}</span>
              <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[8px] bg-ground">
                <Image src={product.image} alt="" fill sizes="48px" className="object-contain p-1" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{product.name}</span>
                <span className="block truncate text-xs text-muted">{product.brand} · {product.kind === "phone" ? "Phone" : "Laptop"}</span>
              </span>
              <Link href={`/console/products/${slug}/edit`} className="shrink-0 px-1 text-[12px] font-bold text-accent hover:underline">Edit</Link>
              <span className="flex shrink-0 items-center gap-1">
                <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move ${product.name} up`} className="grid h-9 w-9 place-items-center rounded-[8px] border border-line text-sm disabled:opacity-30">↑</button>
                <button type="button" onClick={() => move(index, 1)} disabled={index === slugs.length - 1} aria-label={`Move ${product.name} down`} className="grid h-9 w-9 place-items-center rounded-[8px] border border-line text-sm disabled:opacity-30">↓</button>
                <button type="button" onClick={() => change(slugs.filter((item) => item !== slug))} aria-label={`Remove ${product.name}`} className="grid h-9 w-9 place-items-center rounded-[8px] border border-line text-sm text-danger">×</button>
              </span>
            </li>
          );
        })}
      </ol>
      {slugs.length < MAX_SHOP_HERO_ITEMS && remaining.length > 0 && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="featured-product">Add a product</label>
          <select id="featured-product" value={choice} onChange={(event) => setChoice(event.target.value)} className="input min-h-11 flex-1">
            <option value="">Choose a product to feature…</option>
            {remaining.map((product) => <option key={product.slug} value={product.slug}>{product.name} · {product.brand}</option>)}
          </select>
          <button type="button" disabled={!choice} onClick={() => { change([...slugs, choice]); setChoice(""); }} className="btn btn-outline min-h-11 px-4 text-sm disabled:opacity-40">Add product</button>
        </div>
      )}
      <p className="text-[13px] text-muted">Need a different photo or feature? <Link href={slugs[0] ? `/console/products/${slugs[0]}/edit` : "/console/products"} className="font-bold text-accent underline">Edit a product</Link>, then return here. The first product above appears first in the carousel.</p>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={pending || slugs.length === 0} onClick={() => start(async () => { const result = await saveShopHero(slugs); if (result.ok) { setSaved(true); setError(""); } else { setError(result.error); setSaved(false); } })} className="btn btn-primary min-h-11 px-5 text-sm disabled:opacity-40">{pending ? "Saving…" : "Save featured items"}</button>
        <Link href="/shop" target="_blank" className="text-[13px] font-bold text-accent underline">Preview shop ↗</Link>
      </div>
      {saved && <p role="status" className="text-[13px] font-semibold text-success">Saved. The shop now shows these products in this order.</p>}
      {error && <p role="alert" className="text-[13px] font-semibold text-danger">{error}</p>}
    </div>
  );
}
