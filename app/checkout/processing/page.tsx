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

  const method = order?.method === "transfer" ? "Bank transfer" : order?.method === "cod" ? "Pay on delivery" : "Card";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-8 text-center" aria-live="polite">
      {/* a payment terminal's progress line rather than a spinner: fills over the wait, then the receipt page takes over */}
      <span className="h-1 w-40 overflow-hidden rounded-full bg-ink/10 md:w-56" aria-hidden>
        <span className="block h-full origin-left bg-ink" style={{ animation: "progress 2200ms cubic-bezier(.2,.8,.2,1) both" }} />
      </span>
      <h1 className="font-display text-2xl font-bold tracking-[-0.02em] md:text-[34px]">
        {order?.method === "cod" ? "Placing your order" : "Confirming your payment"}
      </h1>
      <p className="max-w-md text-[15px] font-medium text-muted md:text-base">
        {order ? `${naira(order.total)} · ${method}. ` : ""}This takes a few seconds, please keep this page open.
      </p>
      <span className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-2">
        <Icon name="lock" size={14} /> Secured payment
      </span>
    </main>
  );
}
