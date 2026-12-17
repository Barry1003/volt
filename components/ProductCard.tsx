"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, ViewTransition } from "react";
import { useCart } from "@/lib/cart";
import { conditionLabel, defaultGrade, naira, type Product } from "@/lib/data";
import { flyToCart } from "@/lib/motion";
import { useWishlist } from "@/lib/wishlist";
import { Icon } from "./icons";
import "./storefront.css";

export const conditionTag: Record<Product["condition"], string> = {
  NEW: "bg-ink text-white",
  "UK USED": "border border-ink/15 bg-surface text-ink",
  REFURBISHED: "bg-refurb text-ink",
};

export function ConditionBadge({ condition, className = "" }: { condition: Product["condition"]; className?: string }) {
  return <span className={`tag ${conditionTag[condition]} ${className}`}>{conditionLabel[condition]}</span>;
}

export function ProductCard({ product, priority = false, vtPrefix }: { product: Product; priority?: boolean; vtPrefix?: string }) {
  const { add, openDrawer } = useCart();
  const [color, setColor] = useState(0);
  const [spin, setSpin] = useState(0);
  const { has, toggle } = useWishlist();
  const liked = has(product.slug);
  const photoRef = useRef<HTMLDivElement>(null);
  const addToCart = () => {
    add({ slug: product.slug, name: product.name, brand: product.brand, kind: product.kind,
      variant: `${product.colors[color].name} · ${product.storage}`, grade: defaultGrade(product.condition),
      price: product.price, image: product.image, care: false }, { silent: true });
    flyToCart(photoRef.current, openDrawer);
  };

  return (
    <article className="sf-product-card group">
      <div className="sf-card-stage">
        <Link href={`/product/${product.slug}`} aria-label={`View ${product.name}`} className="sf-card-photo-link">
          <ViewTransition name={`${vtPrefix ? `${vtPrefix}-` : ""}photo-${product.slug}`} share={vtPrefix ? undefined : "product-photo"}>
            <div ref={photoRef} className="sf-card-photo" key={spin} style={{ animation: spin ? "turn 1.1s cubic-bezier(.2,.8,.2,1) both" : undefined }}>
              <Image src={product.image} alt={product.name} fill loading={priority ? "eager" : "lazy"} draggable={false} sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw" className="object-contain p-[12%] mix-blend-multiply transition-transform duration-500 group-hover:scale-[1.045]" />
            </div>
          </ViewTransition>
        </Link>
        <span className="sf-card-condition">{conditionLabel[product.condition]}</span>
        <button type="button" aria-label={liked ? `Remove ${product.name} from saved` : `Save ${product.name}`} aria-pressed={liked} onClick={() => toggle(product.slug)} className={`sf-card-save ${liked ? "text-[#bc3454]" : ""}`}><Icon name="heart" size={18} /></button>
        <button type="button" onClick={() => setSpin((s) => s + 1)} aria-label={`Rotate ${product.name}`} className="sf-card-rotate"><Icon name="rotate" size={15} /></button>
      </div>
      <div className="sf-card-info">
        <span className="sf-card-brand">{product.brand}</span>
        <Link href={`/product/${product.slug}`} className="sf-card-title">{product.name}</Link>
        <p className="sf-card-specs">{product.specs}</p>
        <div className="sf-card-colors" role="radiogroup" aria-label={`${product.name} colour`}>
          {product.colors.map((c, i) => <button key={c.name} type="button" role="radio" aria-checked={i === color} aria-label={c.name} onClick={() => setColor(i)} title={c.name}><span style={{ background: c.hex }} /></button>)}
          <span className="sf-card-color-name">{product.colors[color].name}</span>
        </div>
        <div className="sf-card-bottom"><div><span className="sf-card-price num">{naira(product.price)}</span>{product.old > product.price && <span className="sf-card-old num">{naira(product.old)}</span>}</div><button type="button" onClick={addToCart} aria-label={`Add ${product.name} to cart`} className="sf-card-add"><Icon name="plus" size={20} /></button></div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return <div className="sf-product-card" aria-hidden="true"><div className="sf-card-stage skeleton" /><div className="sf-card-info"><div className="skeleton h-3 w-16" /><div className="skeleton h-5 w-3/4" /><div className="skeleton h-4 w-24" /></div></div>;
}
