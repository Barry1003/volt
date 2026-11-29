"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { useCart } from "@/lib/cart";
import { conditionLabel, naira, Product } from "@/lib/data";
import { Icon } from "./icons";

export function ConditionBadge({ condition, className = "" }: { condition: Product["condition"]; className?: string }) {
  const style =
    condition === "NEW"
      ? "bg-action text-on-action"
      : condition === "REFURBISHED"
        ? "bg-refurb text-on-action"
        : "bg-white text-ink border border-black/10";
  return (
    <span className={`rounded-full px-2.5 py-1 font-mono text-[10px] font-medium tracking-[0.08em] md:text-[11px] ${style} ${className}`}>
      {condition}
    </span>
  );
}

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const { add } = useCart();
  const [color, setColor] = useState(0);
  const [spin, setSpin] = useState(0);
  const [liked, setLiked] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0, on: false });
  const photo = useRef<HTMLDivElement>(null);

  // Desktop: the device turns towards the pointer
  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !photo.current) return;
    const r = photo.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    setTilt({ y: px * 26, x: -py * 14, on: true });
  };

  const addToCart = () =>
    add({
      slug: product.slug,
      name: product.name,
      brand: product.brand,
      kind: product.kind,
      variant: `${product.colors[color].name} · ${product.storage}`,
      grade: conditionLabel[product.condition],
      price: product.price,
      image: product.image,
      care: false,
    });

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-[20px] border border-black/[0.06] bg-white transition duration-300 ease-[cubic-bezier(.2,.8,.2,1)] hover:-translate-y-0.5 hover:border-accent-line/60 hover:shadow-[0_18px_40px_-12px_rgba(0,0,0,0.12)] md:rounded-3xl">
      {/* Photo */}
      <div
        ref={photo}
        onPointerMove={onMove}
        onPointerLeave={() => setTilt({ x: 0, y: 0, on: false })}
        className="relative h-[150px] overflow-hidden bg-plate md:h-[250px]"
        style={{ perspective: 900 }}
      >
        <button
          type="button"
          onClick={() => setSpin((s) => s + 1)}
          aria-label={`Rotate ${product.name}`}
          className="absolute inset-0 z-10 md:pointer-events-none"
        >
          <span
            key={spin}
            className="absolute inset-0 block [transform-style:preserve-3d]"
            style={{
              transform: tilt.on ? `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale(1.07)` : undefined,
              transition: "transform 400ms cubic-bezier(.2,.8,.2,1)",
              animation: spin > 0 ? "turn 1.1s cubic-bezier(.2,.8,.2,1) both" : undefined,
            }}
          >
            <Image
              src={product.image}
              alt={`${product.name} in ${product.colors[color].name}`}
              fill
              priority={priority}
              draggable={false}
              sizes="(min-width: 1024px) 340px, (min-width: 768px) 30vw, 45vw"
              className="object-contain p-[9%] drop-shadow-[0_14px_18px_rgba(0,0,0,0.12)]"
            />
          </span>
        </button>
        <ConditionBadge condition={product.condition} className="pointer-events-none absolute left-2.5 top-2.5 z-20 md:left-4 md:top-4" />
        <button
          type="button"
          aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={liked}
          onClick={() => setLiked((v) => !v)}
          className={`absolute right-2 top-2 z-20 grid h-8 w-8 place-items-center rounded-full border border-black/[0.08] bg-white/80 backdrop-blur transition md:right-3.5 md:top-3.5 md:h-10 md:w-10 ${liked ? "text-[#e0245e]" : "text-ink"}`}
        >
          <Icon name="heart" size={15} />
        </button>
        <span
          className={`pointer-events-none absolute bottom-2.5 left-2.5 z-20 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 font-mono text-[10px] tracking-[0.06em] text-white transition duration-300 md:bottom-4 md:left-4 md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100`}
        >
          <Icon name="rotate" size={11} className="text-action" />
          <span className="md:hidden">TAP TO TURN</span>
          <span className="hidden md:inline">360° VIEW</span>
        </span>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-1.5 p-3 md:gap-2.5 md:p-5">
        <span className="label !text-[9px] md:!text-[11px]">{product.brand}</span>
        <Link href={`/product/${product.slug}`} className="font-display text-sm font-semibold leading-tight tracking-[-0.01em] after:absolute after:inset-0 after:content-[''] md:text-lg">
          <span className="line-clamp-1">{product.name}</span>
        </Link>
        <p className="line-clamp-1 text-[11px] font-medium text-muted md:text-[13px]">{product.specs}</p>

        <div className="relative z-10 flex items-center gap-1.5 md:gap-2" role="radiogroup" aria-label="Colour">
          {product.colors.map((c, i) => (
            <button
              key={c.name}
              type="button"
              role="radio"
              aria-checked={i === color}
              aria-label={c.name}
              onClick={() => setColor(i)}
              className={`grid h-[18px] w-[18px] place-items-center rounded-full border transition md:h-[22px] md:w-[22px] ${i === color ? "border-2 border-accent-line" : "border-black/15"}`}
            >
              <span className="h-3 w-3 rounded-full border border-black/10 md:h-3.5 md:w-3.5" style={{ background: c.hex }} />
            </button>
          ))}
          <span className="ml-1 hidden text-xs font-medium text-muted-2 md:inline">{product.colors[color].name}</span>
        </div>

        <div className="mt-auto flex items-end justify-between pt-1">
          <div className="flex flex-col">
            <span className="num font-display text-sm font-bold md:text-xl">{naira(product.price)}</span>
            <span className="num hidden text-xs font-medium text-faint line-through md:block">{naira(product.old)}</span>
          </div>
          <button
            type="button"
            onClick={addToCart}
            aria-label={`Add ${product.name} to cart`}
            className="relative z-10 flex h-9 items-center gap-2 rounded-full bg-black/[0.06] px-2.5 text-ink transition-all duration-300 hover:bg-action md:h-11 md:px-3 md:group-hover:bg-action md:group-hover:px-4"
          >
            <Icon name="cart" size={17} />
            <span className="hidden max-w-0 overflow-hidden whitespace-nowrap text-sm font-bold transition-all duration-300 md:inline md:group-hover:max-w-12">
              Add
            </span>
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-black/[0.06] bg-white">
      <div className="skeleton h-[150px] md:h-[250px]" />
      <div className="flex flex-col gap-2 p-3 md:p-5">
        <div className="skeleton h-3 w-16 rounded" />
        <div className="skeleton h-4 w-3/4 rounded" />
        <div className="skeleton h-3 w-1/2 rounded" />
        <div className="skeleton mt-2 h-5 w-24 rounded" />
      </div>
    </div>
  );
}
