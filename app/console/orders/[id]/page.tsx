import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DispatchForm } from "@/components/console/DispatchForm";
import { PrintButton } from "@/components/console/PrintButton";
import { StatusButtons } from "@/components/console/StatusButtons";
import { Badge, StatusTag } from "@/components/console/StatusTag";
import { AssignUnit, ReleaseUnit } from "@/components/console/StockButtons";
import { Avatar } from "@/components/console/ui";
import { Icon } from "@/components/icons";
import { customerOrderCount, getOrderWithEvents } from "@/lib/console-data";
import { careFor, naira } from "@/lib/data";
import { lagosWhen } from "@/lib/lagos";
import { methodLabel, speedLabel, unitPanel } from "@/lib/order-panel";
import { staffState } from "@/lib/staff";
import { nextOrderStatus, ORDER_FLOW, orderAction, orderLabel } from "@/lib/status";

const day = (d: Date) => d.toLocaleDateString("en-NG", { day: "numeric", month: "short", timeZone: "Africa/Lagos" });
const date = (d: Date) => d.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);

/** Step names along the top of the fulfilment card, in ORDER_FLOW order. */
const STEP_NAMES: Record<string, [string, string]> = {
  placed: ["Review order", "Review order"],
  lab_check: ["Lab check", "Lab check"],
  packed: ["Packing", "Packing"],
  out_for_delivery: ["Out for delivery", "Ready to collect"],
  delivered: ["Delivered", "Collected"],
};

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  if ((await staffState()).state !== "staff") return null;
  const { id } = await params;
  const data = await getOrderWithEvents(id);
  if (!data) notFound();
  const { order: o, events } = data;
  const [units, orders] = await Promise.all([unitPanel(o.id, o.items, o.status), customerOrderCount(o)]);

  const pickup = o.speed === "pickup";
  const next = nextOrderStatus(o.status);
  const needsDispatch = next === "out_for_delivery" && !pickup;
  const at = ORDER_FLOW.indexOf(o.status as (typeof ORDER_FLOW)[number]);
  const stopped = at < 0;
  const done = o.status === "delivered";
  const history = [{ status: "placed", note: null as string | null, at: o.placedAt, by: null as string | null }, ...events].reverse();
  const address = pickup ? ["Picks up at the volt. store"] : [o.street, o.area, o.state].filter(Boolean) as string[];
  const eta = pickup ? "Ready the same day" : o.speed === "express" ? `${day(o.placedAt)} to ${day(addDays(o.placedAt, 1))}` : `${day(addDays(o.placedAt, 1))} to ${day(addDays(o.placedAt, 3))}`;
  const phone = o.phone.replace(/\s/g, "");
  const wa = `https://wa.me/${phone.startsWith("0") ? `234${phone.slice(1)}` : phone.replace(/^\+/, "")}`;
  const count = o.items.reduce((n, i) => n + i.qty, 0);
  const linesShort = units.some((l) => l.tracked && l.missing > 0);

  return (
    <main className="flex flex-col gap-6 px-4 py-5 lg:px-8 lg:py-7">
      {/* Title */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/console/orders${o.status === "placed" ? "" : `?status=${o.status}`}`}
              aria-label="Back to orders"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line transition-colors hover:bg-ground print:hidden"
            >
              <Icon name="left" size={18} />
            </Link>
            <h1 className="font-display text-[28px] font-bold tracking-[-0.02em] lg:text-[40px]">{o.id}</h1>
            {o.paymentVerified ? <Badge tone="success">Paid</Badge> : <Badge tone="neutral">{o.method === "cod" ? "Pay on delivery" : "Unpaid"}</Badge>}
            <StatusTag kind="order" status={o.status} pickup={pickup} />
          </div>
          <p className="text-[15px] text-muted">
            Placed {date(o.placedAt)} · Order from <span className="font-medium text-ink">{o.name}</span> · {methodLabel(o.method)} · {speedLabel(o.speed)}
            {pickup ? "" : " delivery"}
          </p>
        </div>
        <div className="flex items-center gap-5 text-[15px] font-medium print:hidden">
          <a href={wa} target="_blank" rel="noreferrer" className="text-accent hover:underline">
            Contact customer
          </a>
          <PrintButton className="text-accent hover:underline">Print invoice</PrintButton>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-6">
          {/* Fulfilment */}
          <section className="card overflow-hidden p-0">
            <div className="flex flex-wrap justify-between gap-2 border-b border-line bg-ground/60 px-5 py-4 text-[15px] text-muted lg:px-7">
              <span>
                Ships from <span className="text-ink">volt. store, Lagos</span>
              </span>
              <span>
                {pickup ? "Pickup" : "Estimated arrival"} <span className="text-ink">{eta}</span>
              </span>
            </div>
            <div className="px-5 py-6 lg:px-7">
              {stopped ? (
                <p className="flex items-center gap-2 text-[15px]">
                  <span className="h-2 w-2 rounded-full bg-danger" />
                  This order was {orderLabel(o.status).toLowerCase()}.
                </p>
              ) : (
                <ol className="grid grid-cols-5 gap-3">
                  {ORDER_FLOW.map((s, k) => {
                    const state = k < at || done ? "done" : k === at ? "now" : "next";
                    return (
                      <li key={s} className="flex min-w-0 flex-col gap-3">
                        <span className={`flex items-center gap-2 text-[13px] lg:text-[15px] ${state === "next" ? "text-muted" : "text-ink"}`}>
                          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${state === "next" ? "bg-faint" : state === "now" ? "bg-(--console-chart-1)" : "bg-ink"}`} />
                          <span className="truncate">{STEP_NAMES[s][pickup ? 1 : 0]}</span>
                        </span>
                        <span className="h-1.5 w-full overflow-hidden rounded-full bg-plate">
                          <span className="block h-full rounded-full bg-(--console-chart-1)" style={{ width: state === "done" ? "100%" : state === "now" ? "50%" : "0%" }} />
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          </section>

          {/* Actions */}
          {(next || o.status === "placed" || o.status === "delivered") && (
            <div className="flex flex-wrap items-start justify-between gap-4 print:hidden">
              <div>
                {o.status === "placed" && <StatusButtons kind="order" id={o.id} from={o.status} steps={[{ to: "cancelled", label: "Cancel order" }]} />}
                {o.status === "delivered" && <StatusButtons kind="order" id={o.id} from={o.status} steps={[{ to: "returned", label: "Record a return" }]} />}
              </div>
              <div className="w-full sm:w-80">
                {needsDispatch ? (
                  <DispatchForm orderId={o.id} from={o.status} />
                ) : (
                  next && <StatusButtons kind="order" id={o.id} from={o.status} steps={[{ to: next, label: orderAction(next, pickup), primary: true }]} />
                )}
              </div>
            </div>
          )}

          {/* Products */}
          <section className="flex flex-col border-t border-line pt-6">
            <div className="flex items-center justify-between pb-4">
              <h2 className="text-xl font-semibold">Products</h2>
              {linesShort ? <Badge tone="warning">Needs units</Badge> : <StatusTag kind="order" status={o.status} pickup={pickup} />}
            </div>
            <ul className="flex flex-col">
              {o.items.map((i) => {
                const line = units.find((l) => l.item.id === i.id);
                return (
                  <li key={i.id} className="flex gap-5 border-b border-line py-5 last:border-b-0">
                    <Link href={`/console/products/${i.slug}`} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-white ring-1 ring-line">
                      <Image src={i.image} alt="" fill sizes="96px" className="object-contain p-2" />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <Link href={`/console/products/${i.slug}`} className="text-lg font-medium hover:underline">
                          {i.name}
                        </Link>
                        <span className="num text-lg font-semibold">{naira((i.price + (i.care ? careFor(i.kind) : 0)) * i.qty)}</span>
                      </div>
                      <span className="font-mono text-xs uppercase text-muted">{i.slug}</span>
                      <span className="text-[15px] text-muted">
                        {i.variant} · {i.grade} · Quantity {i.qty}
                        {i.care ? " · Volt Care" : ""}
                      </span>
                      {line?.tracked && (
                        <div className="mt-1 flex flex-col gap-2">
                          {line.units.map((u) => (
                            <span key={u.id} className="flex flex-wrap items-center gap-3 text-sm">
                              <span className="text-muted">Unit</span>
                              <Link href={`/console/units?status=${u.status}&open=${u.id}`} className="font-mono text-[13px] font-medium underline decoration-line underline-offset-4">
                                {u.serial}
                              </Link>
                              <span className="num text-muted">{u.battery != null ? `Battery ${u.battery}%` : "Sealed"}</span>
                              {line.editable && <ReleaseUnit orderId={o.id} unitId={u.id} serial={u.serial} />}
                            </span>
                          ))}
                          {line.missing > 0 && (
                            <div className="flex flex-col gap-2">
                              <span className="text-sm font-medium text-danger">{line.missing === 1 ? "Needs a unit" : `Needs ${line.missing} units`}</span>
                              {line.editable &&
                                (line.free.length ? (
                                  <div className="max-w-md">
                                    <AssignUnit orderId={o.id} options={line.free} />
                                  </div>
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
                          {line.units.length > 0 && o.status === "placed" && <span className="text-sm text-accent">Reserved item</span>}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Payment */}
          <section className="card flex flex-col gap-4 p-5 lg:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Payment</h2>
              {o.paymentVerified ? <Badge tone="success">Paid{o.paidAt ? ` ${lagosWhen(o.paidAt)}` : ""}</Badge> : <Badge tone="neutral">Not paid yet</Badge>}
            </div>
            <dl className="flex flex-col gap-2.5 text-[15px]">
              <Row k={`Subtotal · ${count} ${count === 1 ? "item" : "items"}`} v={naira(o.subtotal)} />
              <Row k={`${speedLabel(o.speed)} delivery`} v={o.delivery ? naira(o.delivery) : "Free"} />
              {o.discount > 0 && <Row k={`Promo ${o.promoCode}`} v={`−${naira(o.discount)}`} />}
              <div className="mt-1 flex justify-between border-t border-line pt-3">
                <dt className="font-medium">Total · {methodLabel(o.method)}</dt>
                <dd className="num text-lg font-bold">{naira(o.total)}</dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Side panel */}
        <aside className="card flex flex-col gap-6 self-start p-5 lg:p-6">
          <section className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">{pickup ? "Pickup" : "Shipping address"}</h2>
            <MapTile label={pickup ? "volt. store" : [o.area, o.state].filter(Boolean).join(", ") || "Lagos"} />
            <div className="flex flex-col gap-1.5 px-1">
              <span className="text-base font-medium">{o.name}</span>
              {address.map((l) => (
                <span key={l} className="text-[15px] text-muted">
                  {l}
                </span>
              ))}
              <span className="text-[15px] text-muted">Nigeria</span>
            </div>
          </section>

          <section className="flex flex-col gap-4 border-t border-line pt-6">
            <div className="flex items-center gap-3">
              <Avatar name={o.name} size={52} />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-base font-medium">{o.name}</span>
                <span className="text-sm text-muted">
                  Total: {orders} {orders === 1 ? "order" : "orders"} · {o.userId ? "Has an account" : "Guest"}
                </span>
              </span>
              <a href={`tel:${phone}`} aria-label={`Call ${o.name}`} className="grid h-10 w-10 place-items-center rounded-lg border border-line transition-colors hover:bg-ground">
                <Icon name="call" size={16} />
              </a>
            </div>
            <div className="flex flex-col items-start gap-2">
              <a href={`mailto:${o.email}`} className="max-w-full truncate rounded-md border border-line px-2.5 py-1 text-sm transition-colors hover:bg-ground">
                {o.email}
              </a>
              <a href={`tel:${phone}`} className="num rounded-md border border-line px-2.5 py-1 text-sm transition-colors hover:bg-ground">
                {o.phone}
              </a>
            </div>
          </section>

          <section className="flex flex-col gap-4 border-t border-line pt-6">
            <h2 className="text-lg font-semibold">Activity</h2>
            <ol className="flex flex-col">
              {history.map((e, k) => (
                <li key={k} className="relative flex gap-3 pb-5 last:pb-0">
                  {k < history.length - 1 && <span className="absolute left-[5px] top-4 h-[calc(100%-12px)] w-px bg-line" aria-hidden="true" />}
                  <span className={`mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full ${k === 0 ? "bg-(--console-chart-1)" : "border-2 border-faint bg-surface"}`} />
                  <span className="flex flex-col gap-0.5 text-sm">
                    <span className="font-medium">{orderLabel(e.status, pickup)}</span>
                    <span className="text-xs text-muted">
                      {lagosWhen(e.at)}
                      {e.by ? ` · ${e.by}` : e.status === "placed" ? " · by the customer" : ""}
                    </span>
                    {e.note && <span className="text-xs text-muted">{e.note}</span>}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </main>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted">{k}</dt>
      <dd className="num font-medium">{v}</dd>
    </div>
  );
}

/** A drawn street-map tile with a pin and the area's name: no map service, so nothing to load or pay for. */
function MapTile({ label }: { label: string }) {
  return (
    <div className="relative h-48 overflow-hidden rounded-xl bg-[#eceae4]" aria-hidden="true">
      <svg viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <g fill="#f8f7f3">
          <rect x="0" y="0" width="360" height="200" fill="#e4e2db" />
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3, 4].map((c) => <rect key={`${r}${c}`} x={8 + c * 74} y={8 + r * 50} width={64 + ((r + c) % 2) * 4} height={40} rx="3" />),
          )}
        </g>
        <path d="M0 128 L360 92" stroke="#fff" strokeWidth="9" />
        <path d="M150 0 L196 200" stroke="#fff" strokeWidth="7" />
        <path d="M0 128 L360 92" stroke="#d9d6cc" strokeWidth="1" strokeDasharray="6 6" />
      </svg>
      <span className="absolute left-3 top-3 rounded-md bg-black/85 px-2.5 py-1 text-[13px] font-medium text-white">{label}</span>
      <span className="absolute left-1/2 top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-action text-on-action shadow-lg ring-4 ring-white">
        <Icon name="pin" size={18} />
      </span>
    </div>
  );
}
