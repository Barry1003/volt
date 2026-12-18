import Link from "next/link";
import { staffState } from "@/lib/staff";
import { Badge, StatusTag } from "@/components/console/StatusTag";
import { Avatar, CardHead, Diff, MoreMenu, compactNaira, niceMax } from "@/components/console/ui";
import { Icon, type IconName } from "@/components/icons";
import { dashboard, overview } from "@/lib/console-data";
import { naira } from "@/lib/data";
import { lagosWhen } from "@/lib/lagos";
import { orderLabel, repairLabel } from "@/lib/status";

export default async function ConsoleOverview() {
  const s = await staffState();
  if (s.state !== "staff") return null;
  const [o, d] = await Promise.all([overview(), dashboard()]);
  const first = s.user.name.trim().split(/\s+/)[0];
  const toFulfil = o.newOrders + o.toPack;
  const k = d.kpis;

  const kpis: { icon: IconName; label: string; value: string; now: number; before: number; money?: boolean; invert?: boolean }[] = [
    { icon: "cash", label: "Monthly revenue", value: naira(k.revenue.now), now: k.revenue.now, before: k.revenue.before, money: true },
    { icon: "clipboard", label: "Orders fulfilled", value: k.fulfilled.now.toLocaleString("en-NG"), now: k.fulfilled.now, before: k.fulfilled.before },
    { icon: "users", label: "New customers", value: k.customers.now.toLocaleString("en-NG"), now: k.customers.now, before: k.customers.before },
    { icon: "card", label: "Refunds issued", value: naira(k.refunds.now), now: k.refunds.now, before: k.refunds.before, money: true, invert: true },
  ];
  const sixMonths = d.months.reduce((n, m) => n + m.now, 0);

  return (
    <main className="flex flex-col gap-6 px-4 py-5 lg:px-8 lg:py-7">
      {/* Greeting */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-3">
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] lg:text-[28px]">{first ? `Welcome back, ${first}!` : "Welcome back!"}</h1>
          <p className="text-base text-muted lg:text-lg">
            Today you have{" "}
            <Link href="/console/orders" className="font-medium text-ink hover:underline">
              {toFulfil} {toFulfil === 1 ? "order" : "orders"}
            </Link>{" "}
            to fulfil,{" "}
            <Link href="/console/repairs" className="font-medium text-ink hover:underline">
              {o.repairsToday.length} {o.repairsToday.length === 1 ? "repair" : "repairs"}
            </Link>{" "}
            booked
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a href="/console/export" download className="btn btn-outline">
            <Icon name="download" size={16} />
            Export
          </a>
          <Link href="/console/products/new" className="btn btn-primary">
            <Icon name="plus" size={16} />
            Add product
          </Link>
        </div>
      </div>

      {/* KPI strip: one card split four ways */}
      <section className="card grid grid-cols-1 overflow-hidden sm:grid-cols-2 xl:grid-cols-4" aria-label="This month">
        {kpis.map((x, i) => (
          <div
            key={x.label}
            className={`flex flex-col gap-4 p-5 lg:p-6 ${i ? "border-t border-line sm:border-t-0" : ""} ${i % 2 ? "sm:border-l" : ""} ${i >= 2 ? "sm:border-t xl:border-t-0" : ""} ${i === 2 ? "xl:border-l" : ""} border-line`}
          >
            <span className="flex items-center gap-2 text-sm text-muted">
              <Icon name={x.icon} size={17} />
              {x.label}
            </span>
            <span className="num text-[28px] font-bold leading-none tracking-tight">{x.value}</span>
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
              <Diff now={x.now} before={x.before} format={x.money ? naira : (n) => n.toLocaleString("en-NG")} invert={x.invert} />
              <span className="text-faint">•</span>
              <span className="text-muted">vs last month</span>
            </span>
          </div>
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* Six months of takings */}
        <section className="card flex flex-col gap-6 p-5 lg:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span className="num text-[28px] font-bold leading-none tracking-tight">{naira(sixMonths)}</span>
              <span className="text-sm text-muted">Total revenue (last 6 months)</span>
            </div>
            <div className="flex items-center gap-4 text-sm text-muted">
              <Legend swatch="bg-(--console-chart-1)">This year</Legend>
              <Legend swatch="bg-(--console-chart-3)">Last year</Legend>
              <MoreMenu
                label="Revenue options"
                items={[
                  { href: "/console/orders?status=delivered", label: "Delivered orders" },
                  { href: "/console/export", label: "Export orders (CSV)", download: true },
                ]}
              />
            </div>
          </div>
          <AreaChart months={d.months} />
        </section>

        <div className="flex flex-col gap-6">
          <OrderStatusCard status={d.status} />
          <CategoryCard byKind={d.byKind} />
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)]">
        {/* Recent orders */}
        <section className="card flex flex-col overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 p-5 lg:p-6">
            <CardHead
              icon="receipt"
              title={
                <span className="flex items-center gap-2">
                  Recent orders <span className="num rounded-md border border-line px-1.5 text-xs font-medium text-muted">{d.recent.length}</span>
                </span>
              }
              sub="The latest orders, newest first"
            />
            <Link href="/console/orders" className="btn btn-outline">
              See all
            </Link>
          </div>
          {d.recent.length === 0 ? (
            <p className="px-6 pb-10 text-center text-sm text-muted">No orders yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] whitespace-nowrap text-sm">
                <thead>
                  <tr className="border-y border-line bg-ground/60 text-left text-[13px] text-muted">
                    <th className="px-5 py-3 font-medium lg:px-6">Customer</th>
                    <th className="px-3 py-3 font-medium">Order</th>
                    <th className="px-3 py-3 font-medium">Placed</th>
                    <th className="px-3 py-3 text-right font-medium">Amount</th>
                    <th className="px-3 py-3 font-medium">Payment</th>
                    <th className="px-5 py-3 font-medium lg:px-6">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {d.recent.map((r) => (
                    <tr key={r.id} className="border-b border-line last:border-b-0 hover:bg-ground/50">
                      <td className="px-5 py-3 lg:px-6">
                        <Link href={`/console/orders/${r.id}`} className="flex items-center gap-3 font-medium">
                          <Avatar name={r.name} size={34} />
                          <span className="truncate">{r.name}</span>
                        </Link>
                      </td>
                      <td className="px-3 py-3 font-mono text-[13px] text-muted">{r.id}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-muted">{lagosWhen(r.placedAt)}</td>
                      <td className="num px-3 py-3 text-right font-medium">{naira(r.total)}</td>
                      <td className="px-3 py-3">{r.paymentVerified ? <Badge tone="success">Paid</Badge> : <Badge tone="neutral">Unpaid</Badge>}</td>
                      <td className="px-5 py-3 lg:px-6">
                        <StatusTag kind="order" status={r.status} pickup={r.speed === "pickup"} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Recent activity */}
        <section className="card flex flex-col gap-5 p-5 lg:p-6">
          <CardHead icon="activity" title="Recent activity" sub="What changed on orders and repairs" />
          {d.events.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">Nothing has happened yet.</p>
          ) : (
            <ol className="flex flex-col">
              {d.events.map((e, i) => (
                <li key={i} className="relative flex gap-3 pb-5 last:pb-0">
                  {i < d.events.length - 1 && <span className="absolute left-[15px] top-8 h-[calc(100%-28px)] w-px bg-line" aria-hidden="true" />}
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-ground text-muted">
                    <Icon name={e.kind === "repair" ? "wrench" : "package"} size={14} />
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5 pt-1 text-sm">
                    <span>
                      <span className="text-muted">{e.kind === "repair" ? "Repair" : "Order"}</span>{" "}
                      <Link href={e.kind === "repair" ? "/console/repairs" : `/console/orders/${e.refId}`} className="font-mono text-[13px] font-medium hover:underline">
                        {e.refId}
                      </Link>{" "}
                      <span className="text-muted">moved to</span> <span className="font-medium">{e.kind === "repair" ? repairLabel(e.status) : orderLabel(e.status)}</span>
                    </span>
                    <span className="text-xs text-faint">
                      {lagosWhen(e.at)}
                      {e.by && ` · by ${e.by}`}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </main>
  );
}

function Legend({ swatch, children }: { swatch: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-2 whitespace-nowrap">
      <span className={`h-2.5 w-2.5 rounded-full ${swatch}`} aria-hidden="true" />
      {children}
    </span>
  );
}

/** A smooth curve through the points (Catmull-Rom turned into cubic Béziers). */
function smooth(pts: [number, number][]) {
  if (pts.length < 2) return "";
  let p = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i - 1] ?? pts[i];
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const [x3, y3] = pts[i + 2] ?? pts[i + 1];
    // Control points stay between the two ends' heights, so the curve never dips below zero or overshoots a peak.
    const lo = Math.min(y1, y2);
    const hi = Math.max(y1, y2);
    const c = (v: number) => Math.min(Math.max(v, lo), hi);
    p += ` C${x1 + (x2 - x0) / 6},${c(y1 + (y2 - y0) / 6)} ${x2 - (x3 - x1) / 6},${c(y2 - (y3 - y1) / 6)} ${x2},${y2}`;
  }
  return p;
}

/** This year's monthly takings as a filled curve, last year's as a fainter one behind it. */
function AreaChart({ months }: { months: { label: string; now: number; before: number }[] }) {
  const W = 600;
  const H = 300;
  const top = niceMax(Math.max(...months.map((m) => Math.max(m.now, m.before))));
  const ticks = [1, 0.75, 0.5, 0.25, 0];
  const x = (i: number) => (i / (months.length - 1)) * W;
  const y = (v: number) => H - (v / top) * H;
  const now = months.map((m, i) => [x(i), y(m.now)] as [number, number]);
  const before = months.map((m, i) => [x(i), y(m.before)] as [number, number]);
  const area = (line: string) => `${line} L${W},${H} L0,${H} Z`;
  return (
    <div className="flex gap-3">
      <div className="flex flex-col justify-between pb-7 text-right text-[11px] text-faint" style={{ height: H + 28 }}>
        {ticks.map((t) => (
          <span key={t} className="num -translate-y-1/2 leading-none">{compactNaira(top * t)}</span>
        ))}
      </div>
      <div className="relative flex-1">
        <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col justify-between" style={{ height: H }}>
          {ticks.map((t) => (
            <span key={t} className="h-px w-full bg-line opacity-70" />
          ))}
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="relative block w-full overflow-visible" style={{ height: H }} role="img" aria-label="Monthly revenue, this year against last year">
          <defs>
            <linearGradient id="rev-now" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--console-chart-1)" stopOpacity="0.35" />
              <stop offset="100%" stopColor="var(--console-chart-1)" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <path d={area(smooth(before))} fill="var(--console-chart-3)" fillOpacity="0.25" />
          <path d={smooth(before)} fill="none" stroke="var(--console-chart-3)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          <path d={area(smooth(now))} fill="url(#rev-now)" />
          <path d={smooth(now)} fill="none" stroke="var(--console-chart-1)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
          {months.map((m, i) => (
            <rect key={m.label} x={x(i) - W / months.length / 2} y={0} width={W / months.length} height={H} fill="transparent">
              <title>{`${m.label}: ${naira(m.now)} this year, ${naira(m.before)} last year`}</title>
            </rect>
          ))}
        </svg>
        <div className="mt-3 flex justify-between text-[11px] text-faint">
          {months.map((m) => (
            <span key={m.label}>{m.label}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

function OrderStatusCard({ status }: { status: { processing: number; shipped: number; delivered: number } }) {
  const parts = [
    { label: "Processing", n: status.processing, c: "bg-(--console-chart-1)" },
    { label: "Out for delivery", n: status.shipped, c: "bg-(--console-chart-2)" },
    { label: "Delivered", n: status.delivered, c: "bg-(--console-chart-3)" },
  ];
  const total = parts.reduce((n, p) => n + p.n, 0);
  const pct = (n: number) => (total ? (n / total) * 100 : 0);
  return (
    <section className="card flex flex-col gap-5 p-5 lg:p-6">
      <CardHead icon="cart" title="Order status" sub={`${total.toLocaleString("en-NG")} ${total === 1 ? "order" : "orders"} this month`}>
        <MoreMenu label="Order status options" items={[{ href: "/console/orders", label: "Open orders" }]} />
      </CardHead>
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-plate">
        {parts.map((p) => p.n > 0 && <span key={p.label} className={`h-full ${p.c}`} style={{ width: `${pct(p.n)}%` }} />)}
      </div>
      <div className="grid grid-cols-3 gap-2 text-sm">
        {parts.map((p, i) => (
          <div key={p.label} className={`flex flex-col gap-2 ${i === 1 ? "items-center" : i === 2 ? "items-end" : ""}`}>
            <span className="num text-muted">{pct(p.n).toFixed(1)}%</span>
            <Legend swatch={p.c}>
              <span className="text-[13px]">{p.label}</span>
            </Legend>
          </div>
        ))}
      </div>
    </section>
  );
}

function CategoryCard({ byKind }: { byKind: Record<string, number> }) {
  const parts = [
    { label: "Phones", v: byKind.phone ?? 0, color: "var(--console-chart-1)" },
    { label: "Laptops", v: byKind.laptop ?? 0, color: "var(--console-chart-2)" },
    { label: "Other", v: byKind.other ?? 0, color: "var(--console-chart-3)" },
  ];
  const total = parts.reduce((n, p) => n + p.v, 0);
  const R = 42;
  const C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <section className="card flex flex-col gap-5 p-5 lg:p-6">
      <CardHead icon="pie" title="Sales by category" sub="Last 90 days" />
      <div className="flex items-center gap-6">
        <div className="relative h-32 w-32 shrink-0">
          <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" role="img" aria-label="Takings by kind of device">
            <circle cx="50" cy="50" r={R} fill="none" stroke="var(--color-plate)" strokeWidth="13" />
            {total > 0 &&
              parts.map((p) => {
                const len = (p.v / total) * C;
                const el = len > 0 && (
                  <circle key={p.label} cx="50" cy="50" r={R} fill="none" stroke={p.color} strokeWidth="13" strokeDasharray={`${Math.max(len - 1.5, 0)} ${C}`} strokeDashoffset={-offset} />
                );
                offset += len;
                return el;
              })}
          </svg>
          <span className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="num text-lg font-bold leading-tight">{compactNaira(total)}</span>
            <span className="text-[11px] text-muted">Total</span>
          </span>
        </div>
        <ul className="flex min-w-0 flex-1 flex-col gap-3 text-sm">
          {parts.map((p) => (
            <li key={p.label} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p.color }} aria-hidden="true" />
              <span className="flex-1 truncate text-muted">{p.label}</span>
              <span className="num font-medium">{compactNaira(p.v)}</span>
              <span className="num w-10 text-right text-muted">{total ? Math.round((p.v / total) * 100) : 0}%</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
