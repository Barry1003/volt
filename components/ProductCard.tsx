"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, ViewTransition } from "react";
import { useCart } from "@/lib/cart";
import { conditionLabel, defaultGrade, naira, Product } from "@/lib/data";
import { flyToCart } from "@/lib/motion";
import { useWishlist } from "@/lib/wishlist";
import { Icon } from "./icons";

/** The condition code: the same three looks on cards, product pages, the cart and orders. */
export const conditionTag: Record<Product["condition"], string> = {
  NEW: "bg-ink text-white",
  "UK USED": "border border-ink bg-surface text-ink",
  REFURBISHED: "bg-refurb text-ink",
};

export function ConditionBadge({ condition, className = "" }: { condition: Product["condition"]; className?: string }) {
  return (
    <span className={`tag ${conditionTag[condition]} ${className}`}>
      {conditionLabel[condition]}
    </span>
  );
}

export function ProductCard({ product, priority = false, vtPrefix }: { product: Product; priority?: boolean; vtPrefix?: string }) {
  const { add, openDrawer } = useCart();
  const [color, setColor] = useState(0);
  const [spin, setSpin] = useState(0);
  const { has, toggle } = useWishlist();
  const liked = has(product.slug);
  const photoRef = useRef<HTMLDivElement>(null);

  // The cart is saved at once; the photo's flight is only the receipt, and the drawer opens when it lands.
  const addToCart = () => {
    addNow();
    flyToCart(photoRef.current, openDrawer);
  };
  const addNow = () =>
    add({
      slug: product.slug,
      name: product.name,
      brand: product.brand,
      kind: product.kind,
      variant: `${product.colors[color].name} · ${product.storage}`,
      grade: defaultGrade(product.condition),
      price: product.price,
      image: product.image,
      care: false,
    }, { silent: true });

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-[16px] border border-line bg-surface transition-[transform,box-shadow,border-color] duration-150 ease-[cubic-bezier(.2,.8,.2,1)] hover:-translate-y-0.5 hover:border-black/20 hover:shadow-[0_12px_28px_-14px_rgba(18,19,20,0.25)]">
      {/* Photo */}
      {/* No perspective here: it would make a stacking context and bury the heart under the card's link. */}
      <div className="relative h-[150px] overflow-hidden bg-plate md:h-[250px]">
        <button
          type="button"
          onClick={() => setSpin((s) => s + 1)}
          aria-label={`Rotate ${product.name}`}
          className="absolute inset-0 z-10 md:pointer-events-none"
          style={{ perspective: 900 }}
        >
          <span
            key={spin}
            className="absolute inset-0 block transition-transform duration-[280ms] ease-[cubic-bezier(.2,.8,.2,1)] [transform-style:preserve-3d] md:group-hover:scale-[1.03]"
            style={{ animation: spin > 0 ? "turn 1.1s cubic-bezier(.2,.8,.2,1) both" : undefined }}
          >
            {/* Same name as the product page photo, so opening the card morphs the photo into place. */}
            <ViewTransition name={`${vtPrefix ? `${vtPrefix}-` : ""}photo-${product.slug}`} share={vtPrefix ? undefined : "product-photo"}>
            <div ref={photoRef} className="absolute inset-0 bg-plate">
            <Image
              src={product.image}
              alt={product.name}
              fill
              priority={priority}
              draggable={false}
              sizes="(min-width: 1024px) 340px, (min-width: 768px) 30vw, 45vw"
              // Uploaded photos have a background of their own (usually white): it is blended into the plate instead of
              // getting a drop shadow, which would outline the photo's edge.
              className={`object-contain p-[9%] ${product.image.startsWith("/api/photos/") ? "mix-blend-multiply" : "drop-shadow-[0_12px_14px_rgba(0,0,0,0.1)]"}`}
            />
            </div>
            </ViewTransition>
          </span>
        </button>
        <ConditionBadge condition={product.condition} className="pointer-events-none absolute left-2.5 top-2.5 z-20 md:left-3.5 md:top-3.5" />
        <button
          type="button"
          aria-label={liked ? `Remove ${product.name} from saved` : `Save ${product.name}`}
          aria-pressed={liked}
          onClick={() => toggle(product.slug)}
          className={`absolute right-2 top-2 z-20 grid h-8 w-8 before:absolute before:-inset-1.5 before:content-[''] place-items-center rounded-[8px] border border-line bg-surface/90 transition-colors duration-150 md:right-3 md:top-3 md:h-10 md:w-10 ${liked ? "text-[#e0245e]" : "text-ink"}`}
        >
          <Icon name="heart" size={15} />
        </button>
        <span className="pointer-events-none absolute bottom-2.5 left-2.5 z-20 flex items-center gap-1.5 rounded-[6px] bg-surface/90 px-2 py-1 text-xs font-semibold text-ink-2 transition-opacity duration-150 md:bottom-3 md:left-3 md:opacity-0 md:group-hover:opacity-100">
          <Icon name="rotate" size={12} />
          <span className="md:hidden">Tap to turn</span>
          <span className="hidden md:inline">Drag to turn on its page</span>
        </span>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-1.5 p-3 md:gap-2.5 md:p-5">
        <span className="label !text-xs">{product.brand}</span>
        <Link href={`/product/${product.slug}`} className="font-display text-sm font-semibold leading-tight tracking-[-0.01em] after:absolute after:inset-0 after:content-[''] md:text-lg">
          <span className="line-clamp-1">{product.name}</span>
        </Link>
        <p className="line-clamp-1 text-xs font-medium text-muted md:text-[13px]">{product.specs}</p>

        <div className="relative z-10 flex items-center gap-1.5 md:gap-2" role="radiogroup" aria-label="Colour">
          {product.colors.map((c, i) => (
            <button
              key={c.name}
              type="button"
              role="radio"
              aria-checked={i === color}
              aria-label={c.name}
              onClick={() => setColor(i)}
              className={`relative grid h-[20px] w-[20px] place-items-center rounded-full border transition-colors duration-150 before:absolute before:-inset-1.5 before:content-[''] md:h-[22px] md:w-[22px] ${i === color ? "border-2 border-ink" : "border-black/15"}`}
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
            className="relative z-10 grid h-10 w-10 place-items-center rounded-[10px] border border-line bg-surface text-ink transition-[background-color,border-color,transform] duration-150 before:absolute before:-inset-1 before:content-[''] hover:-translate-y-px hover:border-action hover:bg-action active:translate-y-px active:scale-[.985] md:h-11 md:w-11"
          >
            <Icon name="cart" size={18} />
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-[16px] border border-line bg-surface">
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
