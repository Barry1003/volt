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
  if ((await staffState()).state !== "staff") return null;
  const [o, low, revenue] = await Promise.all([overview(), lowStockCount(), revenueByDay(7)]);
  const repairs = [...o.repairsToday].sort((a, b) => slotMinutes(a.slot) - slotMinutes(b.slot));
  const weekTotal = revenue.reduce((s, d) => s + d.total, 0);

  const stats = [
    { k: "Sales today", v: naira(o.salesToday), sub: `${o.ordersToday} ${o.ordersToday === 1 ? "order" : "orders"}`, icon: "cash" as const },
    { k: "To pack", v: String(o.toPack), sub: `${o.newOrders} new, not started`, href: "/console/orders?status=lab_check", icon: "package" as const },
    { k: "Repairs today", v: String(repairs.length), sub: dayKeyLabel(lagosDayKey()), href: "/console/repairs", icon: "wrench" as const },
    { k: "Running low", v: String(low), sub: `≤ ${LOW_STOCK} units on sale`, href: "/console/products", icon: "arrowUp" as const },
  ];

  return (
    <>
      <PageHead title="Overview" sub={`${dayKeyLabel(lagosDayKey())} · Lagos time`} />
      <main className="flex flex-col gap-4 px-4 py-4 lg:gap-6 lg:px-6 lg:py-6">
        {/* KPI cards */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4" aria-label="Today">
          {stats.map((s) => {
            const inner = (
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-medium text-muted">{s.k}</span>
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-ground">
                    <Icon name={s.icon} size={16} className="text-muted" />
                  </span>
                </div>
                <span className="num text-2xl font-semibold tracking-tight">{s.v}</span>
                <span className="text-xs font-medium text-muted">{s.sub}</span>
              </div>
            );
            const cls = "card flex flex-col p-4 lg:p-5 transition-colors hover:border-ink/20";
            return s.href ? (
              <Link key={s.k} href={s.href} className={cls}>{inner}</Link>
            ) : (
              <div key={s.k} className={cls}>{inner}</div>
            );
          })}
        </section>

        {/* Revenue chart */}
        <section className="card flex flex-col gap-4 p-4 lg:p-6">
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-0.5">
              <h2 className="text-sm font-semibold">Revenue</h2>
              <span className="text-xs text-muted">Last 7 days</span>
            </div>
            <span className="num text-xl font-semibold tracking-tight lg:text-2xl">{naira(weekTotal)}</span>
          </div>
          <RevenueChart data={revenue} />
        </section>

        {/* Two-column: orders + repairs */}
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
          <section className="card flex flex-col">
            <div className="flex items-center justify-between border-b border-line px-4 py-3 lg:px-5">
              <h2 className="text-sm font-semibold">Needs attention</h2>
              <Link href="/console/orders" className="text-xs font-semibold text-muted hover:text-ink">
                View all
              </Link>
            </div>
            {o.needOrders.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-muted">No pending orders right now.</p>
            ) : (
              <ul className="flex flex-col">
                {o.needOrders.map((x, k) => (
                  <li key={x.id} className={k ? "border-t border-line" : ""}>
                    <Link href={`/console/orders?status=placed&open=${x.id}`} className="flex items-center gap-3 px-4 py-3 text-sm transition-colors hover:bg-ground lg:px-5">
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate font-semibold">
                          {x.items[0]?.name}
                          {x.items.length > 1 ? ` + ${x.items.length - 1} more` : ""}
                        </span>
                        <span className="truncate text-xs text-muted">
                          <span className="font-mono">{x.id}</span> · {x.name} · {lagosWhen(x.placedAt)}
                        </span>
                      </span>
                      {x.speed === "express" && <span className="tag border border-ink text-ink">Express</span>}
                      <Icon name="right" size={16} className="shrink-0 text-faint" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card flex flex-col">
            <div className="flex items-center justify-between border-b border-line px-4 py-3 lg:px-5">
              <h2 className="text-sm font-semibold">Repairs today</h2>
              <Link href="/console/repairs" className="text-xs font-semibold text-muted hover:text-ink">
                View all
              </Link>
            </div>
            {repairs.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-muted">No repairs booked for today.</p>
            ) : (
              <ul className="flex flex-col">
                {repairs.map((r, k) => (
                  <li key={r.id} className={`flex items-center gap-3 px-4 py-3 text-sm lg:px-5 ${k ? "border-t border-line" : ""}`}>
                    <span className="num w-16 shrink-0 text-sm font-semibold">{r.slot}</span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-semibold">
                        {r.device} · {r.problem}
                      </span>
                      <span className="truncate text-xs text-muted">
                        {r.name} · {r.method === "pickup" ? "We pick up" : "Walk-in"}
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
  const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return (
    <div className="flex items-end gap-2" style={{ height: 140 }}>
      {data.map((d) => {
        const pct = max > 0 ? (d.total / max) * 100 : 0;
        const date = new Date(d.day + "T12:00:00");
        const label = dayLabels[date.getDay()];
        const isToday = d.day === data[data.length - 1]?.day;
        return (
          <div key={d.day} className="flex flex-1 flex-col items-center gap-2">
            <div className="relative w-full" style={{ height: 110 }}>
              <div
                className={`absolute inset-x-1 bottom-0 rounded-t-md transition-all ${isToday ? "bg-ink" : "bg-ink/10"}`}
                style={{ height: `${Math.max(pct, 3)}%` }}
                title={`${label}: ${naira(d.total)}`}
              />
            </div>
            <span className={`text-[11px] font-medium ${isToday ? "text-ink" : "text-muted"}`}>{label}</span>
          </div>
        );
      })}
    </div>
  );
}
