import Link from "next/link";
import { PageHead } from "@/components/console/PageHead";
import { staffState } from "@/lib/staff";
import { Badge, StatusTag, statusTone } from "@/components/console/StatusTag";
import { Icon } from "@/components/icons";
import { orderCounts, overview, revenueByDay } from "@/lib/console-data";
import { orderLabel, ORDER_FLOW } from "@/lib/status";
import { LOW_STOCK, lowStockCount } from "@/lib/stock";
import { naira } from "@/lib/data";
import { dayKeyLabel, lagosDayKey, lagosWhen } from "@/lib/lagos";
import { slotMinutes } from "@/lib/console-format";

export default async function ConsoleOverview() {
  if ((await staffState()).state !== "staff") return null;
  const [o, low, fortnight, counts] = await Promise.all([overview(), lowStockCount(), revenueByDay(14), orderCounts()]);
  const repairs = [...o.repairsToday].sort((a, b) => slotMinutes(a.slot) - slotMinutes(b.slot));
  const revenue = fortnight.slice(7);
  const before = fortnight.slice(0, 7);
  const weekTotal = revenue.reduce((s, d) => s + d.total, 0);
  const lastWeekTotal = before.reduce((s, d) => s + d.total, 0);
  const yesterday = revenue[revenue.length - 2]?.total ?? 0;
  const change = (now: number, then: number) => (then > 0 ? ((now - then) / then) * 100 : null);

  const stats = [
    { k: "Sales today", v: naira(o.salesToday), sub: `${o.ordersToday} ${o.ordersToday === 1 ? "order" : "orders"}`, icon: "cash" as const, trend: change(o.salesToday, yesterday) },
    { k: "To pack", v: String(o.toPack), sub: `${o.newOrders} new, not started`, href: "/console/orders?status=lab_check", icon: "package" as const },
    { k: "Repairs today", v: String(repairs.length), sub: dayKeyLabel(lagosDayKey()), href: "/console/repairs", icon: "wrench" as const },
    { k: "Running low", v: String(low), sub: `≤ ${LOW_STOCK} units on sale`, href: "/console/products", icon: "box" as const },
  ];

  return (
    <>
      <PageHead title="Overview" sub={`${dayKeyLabel(lagosDayKey())} · Lagos time`} />
      <main className="flex flex-col gap-4 px-4 py-4 lg:gap-6 lg:px-6 lg:py-6">
        {/* KPI cards */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4" aria-label="Today">
          {stats.map((s) => {
            const t = "trend" in s ? s.trend : null;
            const inner = (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm text-muted">{s.k}</span>
                  <Icon name={s.icon} size={16} className="text-faint" />
                </div>
                <span className="num text-[26px] font-semibold leading-none tracking-tight">{s.v}</span>
                <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted">
                  {t != null && <Trend pct={t} label="vs yesterday" />}
                  <span className="truncate">{s.sub}</span>
                </span>
              </>
            );
            const cls = "card flex flex-col gap-3 p-4 transition-colors lg:p-5";
            return s.href ? (
              <Link key={s.k} href={s.href} className={`${cls} hover:border-faint`}>{inner}</Link>
            ) : (
              <div key={s.k} className={cls}>{inner}</div>
            );
          })}
        </section>

        <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
          {/* Revenue chart */}
          <section className="card flex flex-col gap-5 p-4 lg:col-span-2 lg:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <h2 className="text-base font-semibold">Revenue</h2>
                <span className="text-sm text-muted">Last 7 days against the 7 before</span>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="num text-2xl font-semibold tracking-tight">{naira(weekTotal)}</span>
                {change(weekTotal, lastWeekTotal) != null && <Trend pct={change(weekTotal, lastWeekTotal)!} label="vs last week" />}
              </div>
            </div>
            <RevenueChart data={revenue} before={before} />
            <div className="flex items-center gap-4 text-xs text-muted">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-ink" />This week</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-ink/20" />Week before</span>
            </div>
          </section>

          {/* Orders by status */}
          <section className="card flex flex-col gap-5 p-4 lg:p-6">
            <div className="flex flex-col gap-1">
              <h2 className="text-base font-semibold">Open orders</h2>
              <span className="text-sm text-muted">Where every unfinished order is now</span>
            </div>
            <OrderPipeline counts={counts} />
          </section>
        </div>

        {/* Two-column: orders + repairs */}
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
          <section className="card flex flex-col">
            <div className="flex items-center justify-between border-b border-line px-4 py-3.5 lg:px-6">
              <h2 className="text-base font-semibold">Needs attention</h2>
              <Link href="/console/orders" className="btn btn-outline min-h-8 px-3 text-[13px]">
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
                      {x.speed === "express" && <Badge tone="warning">Express</Badge>}
                      <Icon name="right" size={16} className="shrink-0 text-faint" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card flex flex-col">
            <div className="flex items-center justify-between border-b border-line px-4 py-3.5 lg:px-6">
              <h2 className="text-base font-semibold">Repairs today</h2>
              <Link href="/console/repairs" className="btn btn-outline min-h-8 px-3 text-[13px]">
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

function Trend({ pct, label }: { pct: number; label?: string }) {
  const up = pct >= 0;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${up ? "text-success" : "text-danger"}`}>
      <Icon name={up ? "trendUp" : "trendDown"} size={14} strokeWidth={2} />
      <span className="num">{`${up ? "+" : "−"}${Math.abs(pct).toFixed(1)}%`}</span>
      {label && <span className="whitespace-nowrap font-normal text-muted">{label}</span>}
    </span>
  );
}

/** Daily takings as bars, this week solid, the same weekday a week earlier faint beside it, on a light grid. */
function RevenueChart({ data, before }: { data: { day: string; total: number }[]; before: { day: string; total: number }[] }) {
  const top = niceMax(Math.max(...data.map((d) => d.total), ...before.map((d) => d.total), 1));
  const ticks = [1, 0.75, 0.5, 0.25, 0];
  const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const H = 180;
  return (
    <div className="flex gap-3">
      <div className="flex flex-col justify-between pb-6 text-right text-[11px] text-muted" style={{ height: H + 24 }}>
        {ticks.map((t) => (
          <span key={t} className="num -translate-y-1/2 leading-none">{compactNaira(top * t)}</span>
        ))}
      </div>
      <div className="relative flex-1">
        <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col justify-between" style={{ height: H }}>
          {ticks.map((t) => (
            <span key={t} className={`h-px w-full ${t === 0 ? "bg-line" : "border-t border-dashed border-line"}`} />
          ))}
        </div>
        <div className="relative flex items-end gap-2 lg:gap-4" style={{ height: H + 24 }}>
          {data.map((d, i) => {
            const prev = before[i]?.total ?? 0;
            const date = new Date(d.day + "T12:00:00");
            const isToday = i === data.length - 1;
            return (
              <div key={d.day} className="flex h-full flex-1 flex-col items-center gap-2">
                <div className="flex w-full flex-1 items-end justify-center gap-1" style={{ maxHeight: H }}>
                  <span
                    className="w-full max-w-5 rounded-t-[4px] bg-ink/20"
                    style={{ height: `${Math.max((prev / top) * 100, 1)}%` }}
                    title={`Week before: ${naira(prev)}`}
                  />
                  <span
                    className="w-full max-w-5 rounded-t-[4px] bg-ink"
                    style={{ height: `${Math.max((d.total / top) * 100, 1)}%` }}
                    title={`${dayLabels[date.getDay()]}: ${naira(d.total)}`}
                  />
                </div>
                <span className={`text-[11px] ${isToday ? "font-semibold text-ink" : "text-muted"}`}>{isToday ? "Today" : dayLabels[date.getDay()]}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Every unfinished order by step, as a share of all open orders. */
function OrderPipeline({ counts }: { counts: Record<string, number> }) {
  const steps = ORDER_FLOW.filter((s) => s !== "delivered");
  const total = steps.reduce((n, s) => n + counts[s], 0);
  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex items-baseline gap-2">
        <span className="num text-[26px] font-semibold leading-none tracking-tight">{total}</span>
        <span className="text-sm text-muted">{total === 1 ? "order in progress" : "orders in progress"}</span>
      </div>
      <div className="flex h-2 w-full gap-1 overflow-hidden rounded-full">
        {total === 0 ? (
          <span className="h-full w-full bg-plate" />
        ) : (
          steps.map((s) => counts[s] > 0 && <span key={s} className={`h-full ${BAR[statusTone(s)]}`} style={{ width: `${(counts[s] / total) * 100}%` }} />)
        )}
      </div>
      <ul className="flex flex-col gap-1">
        {steps.map((s) => (
          <li key={s}>
            <Link href={s === "placed" ? "/console/orders" : `/console/orders?status=${s}`} className="-mx-2 flex h-9 items-center gap-2.5 rounded-md px-2 text-sm transition-colors hover:bg-ground">
              <span className={`h-2 w-2 rounded-sm ${BAR[statusTone(s)]}`} />
              <span className="flex-1">{orderLabel(s)}</span>
              <span className="num font-semibold">{counts[s]}</span>
              <span className="num w-10 text-right text-xs text-muted">{total ? `${Math.round((counts[s] / total) * 100)}%` : "–"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

const BAR: Record<string, string> = { new: "bg-ink", warning: "bg-warning", info: "bg-info", neutral: "bg-faint", success: "bg-success", danger: "bg-danger" };

/** An axis top made of four round steps (1, 2, 2.5 or 5 times a power of ten) that clears the highest bar. */
function niceMax(n: number) {
  const raw = n / 4;
  const p = 10 ** Math.floor(Math.log10(raw));
  return ([1, 2, 2.5, 5, 10].find((m) => m * p >= raw) ?? 10) * p * 4;
}

function compactNaira(n: number) {
  if (n >= 1_000_000) return `₦${+(n / 1_000_000).toFixed(2)}m`;
  if (n >= 1_000) return `₦${+(n / 1_000).toFixed(0)}k`;
  return `₦${Math.round(n)}`;
}
