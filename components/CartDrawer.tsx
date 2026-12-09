"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { useCart } from "@/lib/cart";
import { naira } from "@/lib/data";
import { ChargeBar } from "./ChargeBar";
import { Icon } from "./icons";

export function CartDrawer() {
  const { drawerOpen, closeDrawer, lastAdded, subtotal, count } = useCart();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeDrawer();
    window.addEventListener("keydown", onKey);
    panel.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, closeDrawer]);

  if (!drawerOpen || !lastAdded) return null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Added to your cart">
      <button aria-label="Close" onClick={closeDrawer} className="absolute inset-0 animate-fade-in bg-ink/45" />
      <div
        ref={panel}
        tabIndex={-1}
        className="absolute inset-x-0 bottom-0 flex animate-slide-up flex-col gap-4 rounded-t-[16px] bg-surface px-5 pb-8 pt-3 outline-none md:inset-y-0 md:left-auto md:right-0 md:w-[440px] md:animate-slide-in-right md:gap-5 md:rounded-none md:border-l md:border-line md:p-7"
      >
        <span className="mx-auto h-[5px] w-10 rounded-full bg-black/15 md:hidden" />
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-ink text-white">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="draw-check" aria-hidden>
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
            <h2 className="font-display text-[19px] font-semibold tracking-[-0.02em] md:text-xl">Added to your cart</h2>
          </div>
          <button aria-label="Close" onClick={closeDrawer} className="hidden h-11 w-11 place-items-center rounded-[10px] border border-line md:grid">
            <Icon name="x" size={16} />
          </button>
        </div>

        <div className="flex items-center gap-3.5">
          <div className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-[10px] bg-plate md:h-[88px] md:w-[88px]">
            <Image src={lastAdded.image} alt="" fill sizes="88px" className="object-contain p-2" />
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="font-bold">{lastAdded.name}</p>
            <p className="truncate text-[13px] font-medium text-muted">
              {lastAdded.grade} · {lastAdded.variant}
            </p>
            <p className="num font-display text-[17px] font-bold">{naira(lastAdded.price)}</p>
          </div>
        </div>

        <ChargeBar subtotal={subtotal} />

        <div className="hidden flex-1 md:block" />

        <div className="flex items-center justify-between border-t border-line pt-4">
          <span className="text-[15px] font-medium text-muted">
            Cart subtotal · {count} {count === 1 ? "item" : "items"}
          </span>
          <span className="num font-display text-[22px] font-bold">{naira(subtotal)}</span>
        </div>
        <Link href="/cart" onClick={closeDrawer} className="btn btn-primary py-4 text-base">
          View cart and check out
        </Link>
        <button onClick={closeDrawer} className="btn btn-outline py-[15px] text-base">
          Keep shopping
        </button>
      </div>
    </div>
  );
}
