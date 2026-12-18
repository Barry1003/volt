import Image from "next/image";
import Link from "next/link";
import { Drawer } from "@/components/console/Drawer";
import { PageHead } from "@/components/console/PageHead";
import { staffState } from "@/lib/staff";
import { DispatchForm } from "@/components/console/DispatchForm";
import { StatusButtons } from "@/components/console/StatusButtons";
import { AssignUnit, ReleaseUnit } from "@/components/console/StockButtons";
import { methodLabel, speedLabel, unitPanel } from "@/lib/order-panel";
import { StatusTag, statusTone } from "@/components/console/StatusTag";
import { Icon } from "@/components/icons";
import { getOrderWithEvents, listOrders, orderCounts, whatsappFor } from "@/lib/console-data";
import { TEMPLATES } from "@/lib/whatsapp-templates";
import { careFor, naira } from "@/lib/data";
import { lagosWhen } from "@/lib/lagos";
import { nextOrderStatus, ORDER_FLOW, ORDER_STATUSES, orderAction, orderIsOpen, orderLabel } from "@/lib/status";

const TABS = ["placed", "lab_check", "packed", "out_for_delivery", "delivered", "returned", "cancelled"] as const;

export default async function ConsoleOrders({ searchParams }: { searchParams: Promise<{ status?: string; open?: string }> }) {
  if ((await staffState()).state !== "staff") return null;
  const sp = await searchParams;
  const status = (ORDER_STATUSES as readonly string[]).includes(sp.status ?? "") ? sp.status! : "placed";
  const [counts, rows, opened] = await Promise.all([orderCounts(), listOrders(status), sp.open ? getOrderWithEvents(sp.open) : null]);
  const [units, wa] = opened ? await Promise.all([unitPanel(opened.order.id, opened.order.items, opened.order.status), whatsappFor(opened.order.id)]) : [null, []];
  const here = `/console/orders${status === "placed" ? "" : `?status=${status}`}`;
  const openHref = (id: string) => `/console/orders?${new URLSearchParams({ ...(status === "placed" ? {} : { status }), open: id })}`;

  return (
    <>
      <PageHead title="Orders" sub="Oldest first, so nothing waits too long" />
      <nav aria-label="Order status" className="no-scrollbar mt-4 flex gap-1.5 overflow-x-auto px-4 lg:hidden">
        {TABS.map((t) => {
          const on = t === status;
          return (
            <Link
              key={t}
              href={t === "placed" ? "/console/orders" : `/console/orders?status=${t}`}
              aria-current={on ? "page" : undefined}
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-3 text-[13px] font-medium transition-colors ${on ? "border-ink bg-ink text-on-ink" : "border-line bg-surface text-muted hover:border-ink/20 hover:text-ink"}`}
            >
              {orderLabel(t)}
              <span className={`num text-xs ${on ? "text-on-ink/60" : "text-faint"}`}>{counts[t]}</span>
            </Link>
          );
        })}
      </nav>

      <main className="grid gap-6 px-4 py-4 lg:grid-cols-[220px_minmax(0,1fr)] lg:px-6 lg:py-6">
        <aside className="hidden lg:block">
          <div className="card sticky top-22 flex flex-col gap-1 p-2">
            <span className="flex h-8 items-center px-2 text-xs font-medium text-muted">Order status</span>
            {TABS.map((t) => {
              const on = t === status;
              return (
                <Link
                  key={t}
                  href={t === "placed" ? "/console/orders" : `/console/orders?status=${t}`}
                  aria-current={on ? "page" : undefined}
                  className={`flex h-9 items-center gap-2.5 rounded-md px-2 text-sm transition-colors ${on ? "bg-plate font-semibold" : "text-ink-2 hover:bg-ground"}`}
                >
                  <span className={`h-2 w-2 rounded-full ${DOT[statusTone(t)]}`} />
                  <span className="flex-1">{orderLabel(t)}</span>
                  <span className="num rounded-md bg-ground px-1.5 py-0.5 text-xs font-semibold text-muted ring-1 ring-line ring-inset">{counts[t]}</span>
                </Link>
              );
            })}
          </div>
        </aside>
        <div className="flex min-w-0 flex-col gap-3">
        <div className="hidden items-center justify-between text-sm text-muted lg:flex">
          <span>
            <span className="num font-semibold text-ink">{rows.length}</span> {rows.length === 1 ? "order" : "orders"} · {orderLabel(status).toLowerCase()}
          </span>
          {rows.length > 0 && (
            <span>
              <span className="num font-semibold text-ink">{naira(rows.reduce((n, o) => n + o.total, 0))}</span> total
            </span>
          )}
        </div>
        {rows.length === 0 ? (
          <p className="card px-6 py-14 text-center text-sm text-muted">No orders are {orderLabel(status).toLowerCase()} right now.</p>
        ) : (
          <>
            {/* desktop table */}
            <div className="card hidden overflow-hidden lg:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line">
                  <tr>
                    <th className="h-10 px-4 text-[13px] font-medium text-muted">Order</th>
                    <th className="h-10 px-4 text-[13px] font-medium text-muted">Customer</th>
                    <th className="h-10 px-4 text-[13px] font-medium text-muted">Items</th>
                    <th className="h-10 px-4 text-[13px] font-medium text-muted">Delivery</th>
                    <th className="h-10 px-4 text-right text-[13px] font-medium text-muted">Total</th>
                    <th className="h-10 px-4 text-[13px] font-medium text-muted">Progress</th>
                    <th className="h-10 px-4 text-[13px] font-medium text-muted">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((o) => (
                    <tr key={o.id} className={`border-t border-line transition-colors hover:bg-ground/60 ${sp.open === o.id ? "bg-ground" : ""}`}>
                      <td className="px-4 py-3">
                        <Link href={openHref(o.id)} scroll={false} className="flex flex-col">
                          <span className="font-mono text-[13px] font-medium">{o.id}</span>
                          <span className="text-xs text-muted">{lagosWhen(o.placedAt)}</span>
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <span className="flex flex-col">
                          <span className="font-semibold">{o.name}</span>
                          <span className="num text-xs text-muted">{o.phone}</span>
                        </span>
                      </td>
                      <td className="max-w-[220px] truncate px-4 py-3 text-muted">
                        {o.items.map((i) => `${i.qty > 1 ? `${i.qty} × ` : ""}${i.name}`).join(", ")}
                      </td>
                      <td className="px-4 py-3">
                        <span className="flex flex-col">
                          <span className="font-medium">{speedLabel(o.speed)}</span>
                          <span className="text-xs text-muted">{o.speed === "pickup" ? "At the store" : o.area}</span>
                        </span>
                      </td>
                      <td className="num px-4 py-3 text-right font-semibold">{naira(o.total)}</td>
                      <td className="px-4 py-3">
                        <Progress status={o.status} />
                      </td>
                      <td className="px-4 py-3">
                        <Link href={openHref(o.id)} scroll={false} className="flex items-center justify-between gap-2">
                          <StatusTag kind="order" status={o.status} pickup={o.speed === "pickup"} />
                          <Icon name="right" size={16} className="text-faint" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* phone cards */}
            <ul className="flex flex-col gap-2.5 lg:hidden">
              {rows.map((o) => (
                <li key={o.id}>
                  <Link href={openHref(o.id)} scroll={false} className="card flex flex-col gap-1.5 px-4 py-3.5 transition-colors active:bg-ground">
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[13px] font-medium">{o.id}</span>
                      <StatusTag kind="order" status={o.status} pickup={o.speed === "pickup"} />
                    </span>
                    <span className="truncate text-[15px] font-semibold">{o.items.map((i) => i.name).join(", ")}</span>
                    <span className="flex items-center justify-between text-[13px] text-muted">
                      <span className="truncate">
                        {o.name} · {speedLabel(o.speed)} · {lagosWhen(o.placedAt)}
                      </span>
                      <span className="num shrink-0 font-semibold text-ink">{naira(o.total)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
        </div>
      </main>

      {opened && <OrderDrawer data={opened} units={units!} wa={wa} closeHref={here} />}
    </>
  );
}

function OrderDrawer({
  data: { order: o, events },
  units,
  wa,
  closeHref,
}: {
  data: NonNullable<Awaited<ReturnType<typeof getOrderWithEvents>>>;
  units: Awaited<ReturnType<typeof unitPanel>>;
  wa: Awaited<ReturnType<typeof whatsappFor>>;
  closeHref: string;
}) {
  const pickup = o.speed === "pickup";
  const next = nextOrderStatus(o.status);
  const needsDispatch = next === "out_for_delivery" && !pickup;
  const steps = needsDispatch ? [] : [
    ...(next ? [{ to: next, label: orderAction(next, pickup), primary: true }] : []),
    ...(o.status === "placed" ? [{ to: "cancelled", label: "Cancel order" }] : []),
    ...(o.status === "delivered" ? [{ to: "returned", label: "Record a return" }] : []),
  ];
  const history = [{ status: "placed", note: null, at: o.placedAt, by: null as string | null }, ...events];

  const footer = needsDispatch
    ? <DispatchForm orderId={o.id} from={o.status} />
    : steps.length ? <StatusButtons kind="order" id={o.id} from={o.status} steps={steps} /> : undefined;

  return (
    <Drawer title={o.id} closeHref={closeHref} footer={footer}>
      <div className="flex flex-col gap-5 text-sm">
        <div className="flex items-center justify-between">
          <StatusTag kind="order" status={o.status} pickup={pickup} />
          <span className="text-xs text-muted">Placed {lagosWhen(o.placedAt)}</span>
        </div>
        <Link href={`/console/orders/${o.id}`} className="btn btn-outline min-h-9 justify-between px-3 text-[13px]">
          Open the full order page
          <Icon name="arrowUpRight" size={15} />
        </Link>

        <section className="flex flex-col gap-3">
          {o.items.map((i) => (
            <div key={i.id} className="flex items-center gap-3">
              <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-ground">
                <Image src={i.image} alt="" fill sizes="56px" className="object-contain p-1" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold">
                  {i.qty > 1 ? `${i.qty} × ` : ""}
                  {i.name}
                </span>
                <span className="truncate text-xs text-muted">
                  {i.grade} · {i.variant}
                  {i.care ? " · Volt Care" : ""}
                </span>
              </span>
              <span className="num font-semibold">{naira((i.price + (i.care ? careFor(i.kind) : 0)) * i.qty)}</span>
            </div>
          ))}
          <dl className="flex flex-col gap-1.5 border-t border-line pt-3">
            <Row k="Delivery" v={o.delivery ? naira(o.delivery) : "Free"} />
            {o.discount > 0 && <Row k={`Promo ${o.promoCode}`} v={`−${naira(o.discount)}`} />}
            <Row k={`Total · ${methodLabel(o.method)}`} v={naira(o.total)} strong />
          </dl>
        </section>

        {units.some((l) => l.tracked) && (
          <section className="flex flex-col gap-2">
            <h3 className="text-xs font-semibold text-muted">Units</h3>
            {units
              .filter((l) => l.tracked)
              .map((l) => (
                <div key={l.item.id} className="card flex flex-col px-3.5 py-2">
                  <span className="py-1 text-[13px] font-semibold text-ink-2">
                    {l.item.name} · {l.item.grade} · {l.item.variant}
                  </span>
                  {l.units.map((u) => (
                    <span key={u.id} className="flex items-center justify-between gap-2 border-t border-line py-1">
                      <Link href={`/console/units?status=${u.status}&open=${u.id}`} className="font-mono text-[13px] font-medium underline decoration-line underline-offset-4">
                        {u.serial}
                      </Link>
                      <span className="num ml-auto text-[13px] text-muted">{u.battery != null ? `${u.battery}%` : "Sealed"}</span>
                      {l.editable && <ReleaseUnit orderId={o.id} unitId={u.id} serial={u.serial} />}
                    </span>
                  ))}
                  {l.missing > 0 && (
                    <div className="flex flex-col gap-2 border-t border-line py-2.5">
                      <span className="text-[13px] font-semibold text-danger">
                        {l.missing === 1 ? "Needs a unit" : `Needs ${l.missing} units`}
                      </span>
                      {l.editable &&
                        (l.free.length ? (
                          <AssignUnit orderId={o.id} options={l.free} />
                        ) : (
                          <span className="text-[13px] text-muted">
                            None on sale in this colour, size and grade.{" "}
                            <Link href="/console/units" className="font-semibold text-accent">
                              Check the lab
                            </Link>
                          </span>
                        ))}
                    </div>
                  )}
                </div>
              ))}
          </section>
        )}

        <section className="flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold text-muted">Customer</h3>
          <p className="font-semibold">{o.name}</p>
          <p className="flex flex-wrap gap-x-3">
            <a href={`tel:${o.phone.replace(/\s/g, "")}`} className="num font-medium underline decoration-line underline-offset-4">
              {o.phone}
            </a>
            <span className="text-muted">{o.email}</span>
          </p>
          <p className="text-muted">{pickup ? "Picks up at the store" : [o.street, o.area, o.state].filter(Boolean).join(", ")}</p>
          <p className="text-xs text-muted">{speedLabel(o.speed)} delivery{o.userId ? " · Has an account" : " · Guest"}</p>
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold text-muted">History</h3>
          <ol className="flex flex-col">
            {history.map((e, k) => (
              <li key={k} className="flex gap-3">
                <span className="flex flex-col items-center">
                  <span className={`mt-1.5 h-2 w-2 rounded-full ${k === history.length - 1 ? "bg-ink ring-4 ring-ink/10" : "border border-ink/30"}`} />
                  {k < history.length - 1 && <span className="w-px flex-1 bg-line" />}
                </span>
                <span className="flex flex-col pb-3">
                  <span className="font-semibold">{orderLabel(e.status, pickup)}</span>
                  <span className="text-xs text-muted">
                    {lagosWhen(e.at)}
                    {e.by ? ` · ${e.by}` : k === 0 ? " · by the customer" : ""}
                  </span>
                  {e.note && <span className="text-xs text-muted">{e.note}</span>}
                </span>
              </li>
            ))}
          </ol>
        </section>
        {wa.length > 0 && (
          <section className="flex flex-col gap-1.5">
            <h3 className="text-xs font-semibold text-muted">WhatsApp to the customer</h3>
            {wa.map((m) => (
              <p key={m.id} className="flex justify-between gap-3 text-[13px]">
                <span>{TEMPLATES[m.template as keyof typeof TEMPLATES]?.about ?? m.template}</span>
                <span className={m.status === "failed" ? "text-danger" : "text-muted"} title={m.error ?? undefined}>
                  {m.status === "skipped" ? "Not sent: WhatsApp not connected" : m.status === "failed" ? "Failed" : `${m.status.charAt(0).toUpperCase()}${m.status.slice(1)}`} · {lagosWhen(m.at)}
                </span>
              </p>
            ))}
          </section>
        )}
        {!orderIsOpen(o.status) && o.status !== "delivered" && <p className="text-xs text-muted">This order is closed.</p>}
      </div>
    </Drawer>
  );
}

const DOT: Record<string, string> = { new: "bg-ink", warning: "bg-warning", info: "bg-info", neutral: "bg-faint", success: "bg-success", danger: "bg-danger" };

/** Where an order is along placed → lab check → packed → out → delivered, as five short segments. */
function Progress({ status }: { status: string }) {
  const at = ORDER_FLOW.indexOf(status as (typeof ORDER_FLOW)[number]);
  const stopped = at < 0;
  return (
    <span className="flex w-24 gap-1" title={stopped ? orderLabel(status) : `Step ${at + 1} of ${ORDER_FLOW.length}`}>
      {ORDER_FLOW.map((s, k) => (
        <span key={s} className={`h-1.5 flex-1 rounded-full ${stopped ? "bg-danger/25" : k < at ? "bg-ink" : k === at ? "bg-ink/45" : "bg-plate"} ${at === ORDER_FLOW.length - 1 && !stopped ? "!bg-success" : ""}`} />
      ))}
    </span>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted">{k}</dt>
      <dd className={`num ${strong ? "font-display text-base font-semibold" : "font-medium"}`}>{v}</dd>
    </div>
  );
}
