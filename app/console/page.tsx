import Link from "next/link";
import { PageHead } from "@/components/console/PageHead";
import { staffState } from "@/lib/staff";
import { StatusTag } from "@/components/console/StatusTag";
import { Icon } from "@/components/icons";
import { overview, revenueByDay } from "@/lib/console-data";
import { LOW_STOCK, lowStockCount } from "@/lib/stock";
import { naira } from "@/lib/data";
import { dayKeyLabel, lagosDayKey, lagosWhen } from "@/lib/lagos";
import { slotMinutes } from "@/lib/console-format";

export default async function ConsoleOverview() {
  // Pages render alongside the layout, so each one checks for itself (the layout shows the lock screen).
  if ((await staffState()).state !== "staff") return null;
  const [o, low, revenue] = await Promise.all([overview(), lowStockCount(), revenueByDay(7)]);
  const repairs = [...o.repairsToday].sort((a, b) => slotMinutes(a.slot) - slotMinutes(b.slot));
  const stats = [
    { k: "Sales today", v: naira(o.salesToday), sub: `${o.ordersToday} ${o.ordersToday === 1 ? "order" : "orders"}` },
    { k: "To pack", v: String(o.toPack), sub: `${o.newOrders} new, not started`, href: "/console/orders?status=lab_check" },
    { k: "Repairs today", v: String(repairs.length), sub: dayKeyLabel(lagosDayKey()), href: "/console/repairs" },
    { k: "Running low", v: String(low), sub: `Products with ${LOW_STOCK} or fewer on sale`, href: "/console/products" },
  ];

  return (
    <>
      <PageHead title="Overview" sub={`${dayKeyLabel(lagosDayKey())} · Lagos time`} />
      <main className="flex flex-col gap-5 px-4 py-4 lg:gap-6 lg:px-8 lg:py-6">
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4" aria-label="Today">
          {stats.map((s) => {
            const body = (
              <>
                <span className="text-[13px] font-semibold text-muted-2">{s.k}</span>
                <span className="num font-display text-[22px] font-bold tracking-[-0.02em] lg:text-[28px]">{s.v}</span>
                <span className="text-xs font-medium text-muted">{s.sub}</span>
              </>
            );
            return s.href ? (
              <Link key={s.k} href={s.href} className="card flex flex-col gap-1 px-4 py-4 transition hover:-translate-y-0.5 hover:border-ink/20">
                {body}
              </Link>
            ) : (
              <div key={s.k} className="card flex flex-col gap-1 px-4 py-4">
                {body}
              </div>
            );
          })}
        </section>

        <section className="card flex flex-col gap-3 px-4 py-4 lg:px-6 lg:py-5">
          <h2 className="font-display text-lg font-semibold tracking-[-0.02em]">Revenue · last 7 days</h2>
          <RevenueChart data={revenue} />
        </section>

        <div className="grid gap-5 lg:grid-cols-2 lg:gap-6">
          <section className="card flex flex-col px-4 py-4 lg:px-6 lg:py-5">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold tracking-[-0.02em]">Needs you</h2>
              <Link href="/console/orders" className="text-[13px] font-semibold text-ink-2">
                All orders
              </Link>
            </div>
            {o.needOrders.length === 0 ? (
              <p className="py-6 text-center text-sm font-medium text-muted">No new orders. Everything placed has been started.</p>
            ) : (
              <ul className="flex flex-col">
                {o.needOrders.map((x, k) => (
                  <li key={x.id} className={k ? "border-t border-line" : ""}>
                    <Link href={`/console/orders?status=placed&open=${x.id}`} className="flex min-h-14 items-center gap-3 py-2.5 text-sm">
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate font-bold">
                          {x.items[0]?.name}
                          {x.items.length > 1 ? ` + ${x.items.length - 1} more` : ""}
                        </span>
                        <span className="truncate text-[13px] text-muted">
                          <span className="font-mono">{x.id}</span> · {x.name} · {lagosWhen(x.placedAt)}
                        </span>
                      </span>
                      {x.speed === "express" && <span className="tag border border-ink text-ink">Express</span>}
                      <Icon name="right" size={16} className="text-muted-2" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card flex flex-col px-4 py-4 lg:px-6 lg:py-5">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold tracking-[-0.02em]">Repairs today</h2>
              <Link href="/console/repairs" className="text-[13px] font-semibold text-ink-2">
                Repair board
              </Link>
            </div>
            {repairs.length === 0 ? (
              <p className="py-6 text-center text-sm font-medium text-muted">No repairs booked for today.</p>
            ) : (
              <ul className="flex flex-col">
                {repairs.map((r, k) => (
                  <li key={r.id} className={`flex min-h-14 items-center gap-3 py-2.5 text-sm ${k ? "border-t border-line" : ""}`}>
                    <span className="num w-16 shrink-0 font-bold">{r.slot}</span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-bold">
                        {r.device} · {r.problem}
                      </span>
                      <span className="truncate text-[13px] text-muted">
                        {r.name} · {r.method === "pickup" ? "We pick it up" : "Walk in"}
                      </span>
                    </span>
                    <StatusTag kind="repair" status={r.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </>
  );
}

function RevenueChart({ data }: { data: { day: string; total: number }[] }) {
  const max = Math.max(...data.map((d) => d.total), 1);
  const weekTotal = data.reduce((s, d) => s + d.total, 0);
  const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return (
    <div className="flex flex-col gap-3">
      <span className="num font-display text-[22px] font-bold tracking-[-0.02em] lg:text-[28px]">{naira(weekTotal)}</span>
      <div className="flex items-end gap-1.5 lg:gap-2" style={{ height: 120 }}>
        {data.map((d) => {
          const pct = max > 0 ? (d.total / max) * 100 : 0;
          const date = new Date(d.day + "T12:00:00");
          const label = dayLabels[date.getDay()];
          const isToday = d.day === data[data.length - 1]?.day;
          return (
            <div key={d.day} className="flex flex-1 flex-col items-center gap-1.5">
              <div className="relative w-full" style={{ height: 90 }}>
                <div
                  className={`absolute inset-x-0 bottom-0 rounded-t-[4px] transition-all ${isToday ? "bg-ink" : "bg-ink/15"}`}
                  style={{ height: `${Math.max(pct, 2)}%` }}
                  title={`${label}: ${naira(d.total)}`}
                />
              </div>
              <span className={`text-[11px] font-semibold ${isToday ? "text-ink" : "text-muted"}`}>{label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
