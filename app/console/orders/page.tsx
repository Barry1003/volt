import Image from "next/image";
import Link from "next/link";
import { Drawer } from "@/components/console/Drawer";
import { PageHead } from "@/components/console/PageHead";
import { staffState } from "@/lib/staff";
import { DispatchForm } from "@/components/console/DispatchForm";
import { StatusButtons } from "@/components/console/StatusButtons";
import { AssignUnit, ReleaseUnit } from "@/components/console/StockButtons";
import type { CartItem } from "@/lib/cart-math";
import { freeUnitsFor, orderUnits } from "@/lib/stock";
import { StatusTag } from "@/components/console/StatusTag";
import { Icon } from "@/components/icons";
import { getOrderWithEvents, listOrders, orderCounts } from "@/lib/console-data";
import { careFor, naira } from "@/lib/data";
import { lagosWhen } from "@/lib/lagos";
import { nextOrderStatus, ORDER_STATUSES, orderAction, orderIsOpen, orderLabel } from "@/lib/status";

const TABS = ["placed", "lab_check", "packed", "out_for_delivery", "delivered", "returned", "cancelled"] as const;
const speedLabel = (s: string) => (s === "express" ? "Express" : s === "pickup" ? "Pickup" : "Standard");
const methodLabel = (m: string) => (m === "card" ? "Card" : m === "transfer" ? "Bank transfer" : "Pay on delivery");

export default async function ConsoleOrders({ searchParams }: { searchParams: Promise<{ status?: string; open?: string }> }) {
  // Pages render alongside the layout, so each one checks for itself (the layout shows the lock screen).
  if ((await staffState()).state !== "staff") return null;
  const sp = await searchParams;
  const status = (ORDER_STATUSES as readonly string[]).includes(sp.status ?? "") ? sp.status! : "placed";
  const [counts, rows, opened] = await Promise.all([orderCounts(), listOrders(status), sp.open ? getOrderWithEvents(sp.open) : null]);
  const units = opened ? await unitPanel(opened.order.id, opened.order.items, opened.order.status) : null;
  const here = `/console/orders${status === "placed" ? "" : `?status=${status}`}`;
  const openHref = (id: string) => `/console/orders?${new URLSearchParams({ ...(status === "placed" ? {} : { status }), open: id })}`;

  return (
    <>
      <PageHead title="Orders" sub="Oldest first, so nothing waits too long" />
      <nav aria-label="Order status" className="flex gap-1.5 overflow-x-auto border-b border-line px-4 pb-3 pt-1 lg:px-8">
        {TABS.map((t) => {
          const on = t === status;
          return (
            <Link
              key={t}
              href={t === "placed" ? "/console/orders" : `/console/orders?status=${t}`}
              aria-current={on ? "page" : undefined}
              className={`chip flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap px-3 text-[13px] font-semibold ${on ? "border-ink bg-ink text-white" : ""}`}
            >
              {orderLabel(t)}
              <span className={`num text-xs ${on ? "text-white/70" : "text-muted-2"}`}>{counts[t]}</span>
            </Link>
          );
        })}
      </nav>

      <main className="px-4 py-4 lg:px-8 lg:py-5">
        {rows.length === 0 ? (
          <p className="card px-6 py-14 text-center text-sm font-medium text-muted">No orders are {orderLabel(status).toLowerCase()} right now.</p>
        ) : (
          <>
            {/* desktop table */}
            <table className="card hidden w-full overflow-hidden text-left text-sm lg:table">
              <thead className="border-b border-line text-[13px] text-muted-2">
                <tr>
                  <th className="px-4 py-3 font-semibold">Order</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Items</th>
                  <th className="px-4 py-3 font-semibold">Delivery</th>
                  <th className="px-4 py-3 text-right font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.id} className={`border-t border-line first:border-0 hover:bg-ground ${sp.open === o.id ? "bg-ground" : ""}`}>
                    <td className="px-4 py-2.5">
                      <Link href={openHref(o.id)} scroll={false} className="flex flex-col">
                        <span className="font-mono text-[13px] font-medium">{o.id}</span>
                        <span className="text-xs text-muted">{lagosWhen(o.placedAt)}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="flex flex-col">
                        <span className="font-semibold">{o.name}</span>
                        <span className="num text-xs text-muted">{o.phone}</span>
                      </span>
                    </td>
                    <td className="max-w-[260px] truncate px-4 py-2.5">
                      {o.items.map((i) => `${i.qty > 1 ? `${i.qty} × ` : ""}${i.name}`).join(", ")}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="flex flex-col">
                        <span className="font-semibold">{speedLabel(o.speed)}</span>
                        <span className="text-xs text-muted">{o.speed === "pickup" ? "At the store" : o.area}</span>
                      </span>
                    </td>
                    <td className="num px-4 py-2.5 text-right font-bold">{naira(o.total)}</td>
                    <td className="px-4 py-2.5">
                      <Link href={openHref(o.id)} scroll={false} className="flex items-center justify-between gap-2">
                        <StatusTag kind="order" status={o.status} pickup={o.speed === "pickup"} />
                        <Icon name="right" size={16} className="text-muted-2" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* phone cards */}
            <ul className="flex flex-col gap-2.5 lg:hidden">
              {rows.map((o) => (
                <li key={o.id}>
                  <Link href={openHref(o.id)} scroll={false} className="card flex flex-col gap-1.5 px-4 py-3.5">
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[13px] font-medium">{o.id}</span>
                      <StatusTag kind="order" status={o.status} pickup={o.speed === "pickup"} />
                    </span>
                    <span className="truncate text-[15px] font-bold">{o.items.map((i) => i.name).join(", ")}</span>
                    <span className="flex items-center justify-between text-[13px] text-muted">
                      <span className="truncate">
                        {o.name} · {speedLabel(o.speed)} · {lagosWhen(o.placedAt)}
                      </span>
                      <span className="num shrink-0 font-bold text-ink">{naira(o.total)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>

      {opened && <OrderDrawer data={opened} units={units!} closeHref={here} />}
    </>
  );
}

/** Units held for each line, and units on sale that could fill the lines still short (only while they can change). */
async function unitPanel(id: string, items: CartItem[], status: string) {
  const lines = await orderUnits(id, items);
  const editable = status === "placed" || status === "lab_check";
  return Promise.all(
    lines.map(async (l) => ({ ...l, editable, free: editable && l.missing > 0 ? await freeUnitsFor(l.item.slug, l.grade, l.color, l.storage) : [] })),
  );
}

function OrderDrawer({
  data: { order: o, events },
  units,
  closeHref,
}: {
  data: NonNullable<Awaited<ReturnType<typeof getOrderWithEvents>>>;
  units: Awaited<ReturnType<typeof unitPanel>>;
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
          <span className="text-[13px] text-muted">Placed {lagosWhen(o.placedAt)}</span>
        </div>

        <section className="flex flex-col gap-3">
          {o.items.map((i) => (
            <div key={i.id} className="flex items-center gap-3">
              <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[10px] bg-plate">
                <Image src={i.image} alt="" fill sizes="56px" className="object-contain p-1" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-bold">
                  {i.qty > 1 ? `${i.qty} × ` : ""}
                  {i.name}
                </span>
                <span className="truncate text-[13px] text-muted">
                  {i.grade} · {i.variant}
                  {i.care ? " · Volt Care" : ""}
                </span>
              </span>
              <span className="num font-bold">{naira((i.price + (i.care ? careFor(i.kind) : 0)) * i.qty)}</span>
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
            <h3 className="text-[13px] font-bold text-muted-2">Units</h3>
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
                            <Link href="/console/units" className="font-bold text-accent">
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
          <h3 className="text-[13px] font-bold text-muted-2">Customer</h3>
          <p className="font-bold">{o.name}</p>
          <p className="flex flex-wrap gap-x-3">
            <a href={`tel:${o.phone.replace(/\s/g, "")}`} className="num font-semibold underline decoration-line underline-offset-4">
              {o.phone}
            </a>
            <span className="text-muted">{o.email}</span>
          </p>
          <p className="text-ink-2">{pickup ? "Picks up at the store" : [o.street, o.area, o.state].filter(Boolean).join(", ")}</p>
          <p className="text-[13px] text-muted">{speedLabel(o.speed)} delivery{o.userId ? " · Has an account" : " · Guest"}</p>
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="text-[13px] font-bold text-muted-2">History</h3>
          <ol className="flex flex-col">
            {history.map((e, k) => (
              <li key={k} className="flex gap-3">
                <span className="flex flex-col items-center">
                  <span className={`mt-1 h-2.5 w-2.5 rounded-full ${k === history.length - 1 ? "bg-ink" : "border border-ink/30"}`} />
                  {k < history.length - 1 && <span className="w-px flex-1 bg-ink/15" />}
                </span>
                <span className="flex flex-col pb-3">
                  <span className="font-semibold">{orderLabel(e.status, pickup)}</span>
                  <span className="text-[13px] text-muted">
                    {lagosWhen(e.at)}
                    {e.by ? ` · ${e.by}` : k === 0 ? " · by the customer" : ""}
                  </span>
                  {e.note && <span className="text-[13px] text-ink-2">{e.note}</span>}
                </span>
              </li>
            ))}
          </ol>
        </section>
        {!orderIsOpen(o.status) && o.status !== "delivered" && <p className="text-[13px] text-muted">This order is closed.</p>}
      </div>
    </Drawer>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted">{k}</dt>
      <dd className={`num ${strong ? "font-display text-base font-bold" : "font-semibold"}`}>{v}</dd>
    </div>
  );
}
