"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Icon } from "@/components/icons";
import { useCart } from "@/lib/cart";
import { naira } from "@/lib/data";

export default function ProcessingPage() {
  const { order, ready, clear } = useCart();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    if (!order) {
      router.replace("/cart");
      return;
    }
    const t = setTimeout(() => {
      clear();
      router.replace(`/order/${order.id}`);
    }, 2200);
    return () => clearTimeout(t);
  }, [ready, order, clear, router]);

  const method = order?.method === "transfer" ? "Bank transfer" : order?.method === "cod" ? "Pay on delivery" : "Card ending 4417";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-8 text-center" aria-live="polite">
      <span className="relative h-16 w-16 md:h-[72px] md:w-[72px]">
        <span className="absolute inset-0 rounded-full border-[6px] border-black/10" />
        <span
          className="absolute inset-0 rounded-full border-[6px] border-transparent border-t-accent-line border-r-accent-line"
          style={{ animation: "spin 0.9s linear infinite" }}
        />
      </span>
      <h1 className="font-display text-2xl font-bold tracking-[-0.02em] md:text-[34px]">
        {order?.method === "cod" ? "Placing your order" : "Confirming your payment"}
      </h1>
      <p className="max-w-md text-[15px] font-medium text-muted md:text-base">
        {order ? `${naira(order.total)} · ${method}. ` : ""}This takes a few seconds, please keep this page open.
      </p>
      <span className="flex items-center gap-1.5 text-[13px] font-bold text-accent">
        <Icon name="lock" size={14} /> Secured payment
      </span>
    </main>
  );
}
