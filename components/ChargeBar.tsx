import { FREE_DELIVERY_FROM, naira } from "@/lib/data";

/** Free-delivery progress that fills like a battery charging and turns volt lime once unlocked. */
export function ChargeBar({ subtotal, className = "" }: { subtotal: number; className?: string }) {
  const pct = Math.min(1, subtotal / FREE_DELIVERY_FROM);
  const full = pct >= 1;
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <div
        className="h-2 overflow-hidden rounded-full bg-black/[0.08]"
        role="progressbar"
        aria-label="Progress to free delivery"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct * 100)}
      >
        <span
          className={`block h-full origin-left rounded-full transition-[transform,background-color] duration-[600ms] ease-[cubic-bezier(.2,.8,.2,1)] ${full ? "bg-action" : "bg-ink"}`}
          style={{ transform: `scaleX(${pct})` }}
        />
      </div>
      <p className="text-[13px] font-semibold">
        {full ? "Free delivery unlocked on this order" : `${naira(FREE_DELIVERY_FROM - subtotal)} away from free delivery`}
      </p>
    </div>
  );
}
