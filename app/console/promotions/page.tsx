import Link from "next/link";
import { Drawer } from "@/components/console/Drawer";
import { PageHead } from "@/components/console/PageHead";
import { NewPromoForm, PromoSwitch } from "@/components/console/PromoControls";
import { Icon } from "@/components/icons";
import { getDb } from "@/db";
import { naira } from "@/lib/data";
import { lagosWhen } from "@/lib/lagos";
import { promoLabel, promoProblem, type PromoKind } from "@/lib/promo";
import { staffState } from "@/lib/staff";

export default async function ConsolePromotions({ searchParams }: { searchParams: Promise<{ add?: string }> }) {
  // Pages render alongside the layout, so each one checks for itself (the layout shows the lock screen).
  if ((await staffState()).state !== "staff") return null;
  const sp = await searchParams;
  const db = await getDb();
  const codes = await db.promoCode.findMany({ orderBy: [{ active: "desc" }, { createdAt: "desc" }], take: 200 });
  const [orders] = await Promise.all([
    db.order.groupBy({ by: ["promoCode"], where: { promoCode: { not: null }, status: { notIn: ["cancelled", "returned"] } }, _sum: { discount: true } }),
  ]);
  const given = Object.fromEntries(orders.map((o) => [o.promoCode, o._sum.discount ?? 0]));
  const now = new Date();
  const state = (c: (typeof codes)[number]) => {
    const p = promoProblem(c, now);
    if (!c.active) return "Stopped";
    if (p?.includes("ended")) return "Ended";
    if (p?.includes("used up")) return "Used up";
    return null;
  };

  return (
    <>
      <PageHead title="Promotions" sub="Codes customers type in the cart">
        <Link href="/console/promotions?add=1" scroll={false} className="btn btn-primary min-h-11 shrink-0 px-4 text-sm">
          <Icon name="plus" size={16} strokeWidth={2} />
          New code
        </Link>
      </PageHead>
      <main className="flex flex-col gap-3 px-4 py-4 lg:px-8 lg:py-5">
        {codes.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
            <p className="text-sm font-medium text-muted">No codes yet. A code can take a percentage or an amount off, or make delivery free.</p>
            <Link href="/console/promotions?add=1" scroll={false} className="btn btn-outline min-h-11 px-4 text-sm">
              Create the first code
            </Link>
          </div>
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {codes.map((c) => {
              const s = state(c);
              return (
                <li key={c.code} className="card flex flex-col gap-2 px-4 py-3.5 lg:px-5">
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex min-w-0 flex-col">
                      <span className="font-mono text-[15px] font-semibold">{c.code}</span>
                      <span className="text-[15px] font-bold">{promoLabel({ kind: c.kind as PromoKind, value: c.value, maxOff: c.maxOff })}</span>
                    </span>
                    <PromoSwitch code={c.code} active={c.active} />
                  </div>
                  <p className="text-[13px] text-muted">
                    {[
                      c.minSubtotal ? `Carts of ${naira(c.minSubtotal)} or more` : "Any cart",
                      c.endsAt ? `${s === "Ended" ? "Ended" : "Until"} ${lagosWhen(c.endsAt)}` : "No end date",
                    ].join(" · ")}
                  </p>
                  <div className="flex items-center justify-between border-t border-line pt-2 text-[13px]">
                    <span className="num">
                      <span className="font-bold">{c.uses}</span>
                      {c.maxUses != null ? ` of ${c.maxUses}` : ""} used · {naira(given[c.code] ?? 0)} given
                    </span>
                    {s && s !== "Stopped" && <span className="tag border border-line text-ink-2">{s}</span>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
      {sp.add && (
        <Drawer title="New code" closeHref="/console/promotions">
          <NewPromoForm closeHref="/console/promotions" />
        </Drawer>
      )}
    </>
  );
}
