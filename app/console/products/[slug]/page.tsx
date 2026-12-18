import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PhotoPicker } from "@/components/console/PhotoPicker";
import { Badge } from "@/components/console/StatusTag";
import { PublishSwitch } from "@/components/console/StockButtons";
import { MoreMenu } from "@/components/console/ui";
import { Icon } from "@/components/icons";
import { findProduct } from "@/lib/catalogue";
import { productUnits } from "@/lib/console-data";
import { conditionLabel, gradePrice, gradesFor, photosOf, storagesFor } from "@/lib/data";
import { lagosWhen } from "@/lib/lagos";
import { staffState } from "@/lib/staff";
import { priceOverrides } from "@/lib/stock";
import { getLowStock } from "@/lib/store-server";
import { gradeLabel, unitLabel } from "@/lib/units";

const TABS = [
  ["overview", "Overview"],
  ["variants", "Variants"],
  ["units", "Units"],
  ["activity", "Activity"],
] as const;

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

export default async function ProductDetail({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ tab?: string }> }) {
  if ((await staffState()).state !== "staff") return null;
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const p = await findProduct(slug);
  if (!p) notFound();
  const [units, prices, LOW_STOCK] = await Promise.all([productUnits(slug), priceOverrides(), getLowStock()]);
  const tab = TABS.some(([t]) => t === sp.tab) ? sp.tab! : "overview";

  const price = prices[slug]?.price ?? p.price;
  const old = prices[slug]?.old ?? p.old;
  const storages = storagesFor(p);
  const grades = gradesFor(p.condition);
  const photos = photosOf(p);
  const onHand = units.filter((u) => u.status === "listed" || u.status === "in_lab");
  const variants = p.colors.flatMap((c) =>
    storages.map((s) => {
      const mine = units.filter((u) => u.color === c.name && u.storage === s.id);
      return {
        key: `${c.name}|${s.id}`,
        color: c,
        storage: s,
        onSale: mine.filter((u) => u.status === "listed").length,
        lab: mine.filter((u) => u.status === "in_lab").length,
        from: Math.min(...grades.map((g) => gradePrice({ price, goodOff: p.goodOff }, g.id))) + s.delta,
        to: Math.max(...grades.map((g) => gradePrice({ price, goodOff: p.goodOff }, g.id))) + s.delta,
      };
    }),
  );
  const tracked = units.length > 0;
  const lowVariants = variants.filter((v) => v.onSale <= LOW_STOCK).length;
  const avg = variants.length ? onHand.length / variants.length : 0;

  return (
    <main className="flex flex-col gap-6 px-4 py-5 lg:px-8 lg:py-7">
      {/* Title row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex items-center gap-3">
            <Link href="/console/products" aria-label="Back to products" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line transition-colors hover:bg-ground">
              <Icon name="left" size={18} />
            </Link>
            <h1 className="font-display text-[28px] font-bold leading-tight tracking-[-0.02em] lg:text-4xl">{p.name}</h1>
          </div>
          <p className="flex flex-wrap items-center gap-2 text-[15px] text-muted">
            {p.published ? <Badge tone="success">On sale</Badge> : <Badge tone="neutral">Off sale</Badge>}
            <span>•</span>
            <span>
              {variants.length} {variants.length === 1 ? "variant" : "variants"}
            </span>
            <span>•</span>
            <span>{p.brand}</span>
            <span>•</span>
            <span>{p.kind === "phone" ? "Phone" : "Laptop"}</span>
            <span>•</span>
            <span>{conditionLabel[p.condition]}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center rounded-lg border border-line px-3">
            <PublishSwitch slug={p.slug} name={p.name} published={p.published} />
          </span>
          <span className="mx-1 hidden h-8 w-px bg-line sm:block" aria-hidden="true" />
          <Link href={`/console/units?add=1&product=${p.slug}`} className="btn btn-primary px-4">
            <Icon name="plus" size={16} strokeWidth={2} />
            Add unit
          </Link>
          <Link href={`/console/products/${p.slug}/edit`} className="btn btn-outline px-4">
            <Icon name="pencil" size={15} />
            Edit
          </Link>
          <Link href={`/product/${p.slug}`} target="_blank" className="btn btn-outline px-4">
            <Icon name="layers" size={15} />
            See in shop
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <nav className="flex gap-6 overflow-x-auto border-b border-line" aria-label="Product sections">
        {TABS.map(([t, label]) => (
          <Link
            key={t}
            href={t === "overview" ? `/console/products/${p.slug}` : `/console/products/${p.slug}?tab=${t}`}
            aria-current={tab === t ? "page" : undefined}
            className={`-mb-px whitespace-nowrap border-b-2 pb-3 text-[15px] transition-colors ${tab === t ? "border-ink font-medium text-ink" : "border-transparent text-muted hover:text-ink"}`}
          >
            {label}
            {t === "units" && units.length > 0 && <span className="num ml-1.5 text-xs text-faint">{units.length}</span>}
          </Link>
        ))}
      </nav>

      {tab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
          <section className="card self-start p-4">
            <PhotoPicker photos={photos} name={p.name} />
          </section>
          <div className="flex min-w-0 flex-col gap-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <Stat label="Total stock" value={onHand.length} note={tracked ? `On sale or in the lab, across ${variants.length} variants` : "Not counted yet: sells without a limit"} />
              <Stat label="Low stock" value={tracked ? lowVariants : "–"} note={`Variants with ${LOW_STOCK} or fewer on sale`} tone={tracked && lowVariants > 0 ? "danger" : undefined} />
              <Stat label="Average stock" value={tracked ? +avg.toFixed(1) : "–"} note="Units held per variant" />
            </div>
            <section className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-semibold">Variant lineup</h2>
                <p className="text-sm text-muted">Every colour and size, with what is on sale and its price range.</p>
              </div>
              <ul className="flex flex-col gap-3">
                {variants.map((v, i) => (
                  <VariantRow key={v.key} v={v} slug={p.slug} photo={photos[0]} primary={i === 0} tracked={tracked} low={LOW_STOCK} />
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}

      {tab === "variants" && (
        <section className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-line bg-ground/60 text-left text-[13px] text-muted">
                <th className="px-5 py-3 font-medium">Variant</th>
                {grades.map((g) => (
                  <th key={g.id} className="px-3 py-3 text-right font-medium">
                    {g.label}
                  </th>
                ))}
                <th className="px-3 py-3 text-right font-medium">On sale</th>
                <th className="px-5 py-3 text-right font-medium">In the lab</th>
              </tr>
            </thead>
            <tbody>
              {variants.map((v) => (
                <tr key={v.key} className="border-b border-line last:border-b-0">
                  <td className="px-5 py-3">
                    <span className="flex items-center gap-2.5 font-medium">
                      <span className="h-3.5 w-3.5 rounded-full ring-1 ring-line" style={{ background: v.color.hex }} aria-hidden="true" />
                      {v.color.name} / {v.storage.id}
                    </span>
                  </td>
                  {grades.map((g) => (
                    <td key={g.id} className="num px-3 py-3 text-right">
                      {naira(gradePrice({ price, goodOff: p.goodOff }, g.id) + v.storage.delta)}
                    </td>
                  ))}
                  <td className={`num px-3 py-3 text-right font-medium ${tracked && v.onSale <= LOW_STOCK ? "text-danger" : ""}`}>{v.onSale}</td>
                  <td className="num px-5 py-3 text-right text-muted">{v.lab}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t border-line px-5 py-3 text-[13px] text-muted">
            Prices include each size&apos;s step up. Was-price in the shop: <span className="num">{naira(old)}</span>.
          </p>
        </section>
      )}

      {tab === "units" && (
        <section className="card overflow-x-auto">
          {units.length === 0 ? (
            <p className="px-6 py-14 text-center text-sm text-muted">
              No units yet.{" "}
              <Link href={`/console/units?add=1&product=${p.slug}`} className="font-medium text-ink underline">
                Add the first one
              </Link>
            </p>
          ) : (
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-line bg-ground/60 text-left text-[13px] text-muted">
                  <th className="px-5 py-3 font-medium">{p.kind === "phone" ? "IMEI" : "Serial"}</th>
                  <th className="px-3 py-3 font-medium">Variant</th>
                  <th className="px-3 py-3 font-medium">Grade</th>
                  <th className="px-3 py-3 text-right font-medium">Battery</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Added</th>
                </tr>
              </thead>
              <tbody>
                {units.map((u) => (
                  <tr key={u.id} className="border-b border-line last:border-b-0 hover:bg-ground/50">
                    <td className="px-5 py-3 font-mono text-[13px]">
                      <Link href={`/console/units?status=${u.status}&product=${p.slug}&open=${u.id}`} className="hover:underline">
                        {u.serial}
                      </Link>
                    </td>
                    <td className="px-3 py-3">
                      {u.color} / {u.storage}
                    </td>
                    <td className="px-3 py-3">{gradeLabel(u.grade)}</td>
                    <td className="num px-3 py-3 text-right">{u.battery != null ? `${u.battery}%` : "–"}</td>
                    <td className="px-3 py-3">
                      <Badge tone={u.status === "listed" ? "success" : u.status === "in_lab" ? "warning" : u.status === "reserved" ? "info" : "neutral"}>{unitLabel(u.status)}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-muted">{lagosWhen(u.addedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {tab === "activity" && <Activity units={units} kind={p.kind} />}
    </main>
  );
}

function Stat({ label, value, note, tone }: { label: string; value: number | string; note: string; tone?: "danger" }) {
  return (
    <div className="card flex flex-col gap-3 p-5">
      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">{label}</span>
      <span className={`num text-[32px] font-bold leading-none tracking-tight ${tone === "danger" ? "text-danger" : ""}`}>{value}</span>
      <span className="text-sm text-muted">{note}</span>
    </div>
  );
}

function VariantRow({
  v,
  slug,
  photo,
  primary,
  tracked,
  low: lowAt,
}: {
  v: { color: { name: string; hex: string }; storage: { id: string }; onSale: number; lab: number; from: number; to: number };
  slug: string;
  photo: string;
  primary: boolean;
  tracked: boolean;
  low: number;
}) {
  const low = tracked && v.onSale <= lowAt;
  return (
    <li className="card flex flex-wrap items-center gap-4 p-4">
      <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-white ring-1 ring-line">
        <Image src={photo} alt="" fill sizes="64px" className="object-contain p-1.5" />
        <span className="absolute bottom-1 right-1 h-3.5 w-3.5 rounded-full ring-2 ring-white" style={{ background: v.color.hex }} aria-hidden="true" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2 text-base font-medium">
          {v.color.name} / {v.storage.id}
          {primary && <span className="rounded-md bg-action px-2 py-0.5 text-xs font-semibold text-on-action">Primary</span>}
        </span>
        <span className="flex flex-wrap items-center gap-2 text-sm text-muted">
          <span className="h-2.5 w-2.5 rounded-full ring-1 ring-line" style={{ background: v.color.hex }} aria-hidden="true" />
          <span>{v.color.name}</span>
          <span>•</span>
          <span className={low ? "font-medium text-danger" : ""}>
            {tracked ? `On sale: ${v.onSale}${v.lab ? ` · ${v.lab} in the lab` : ""}${low ? " · Low" : ""}` : "Not counted"}
          </span>
        </span>
      </span>
      <span className="flex flex-col gap-1">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">From</span>
        <span className="num text-base">{naira(v.from)}</span>
      </span>
      <span className="flex flex-col gap-1">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Up to</span>
        <span className="num text-base">{naira(v.to)}</span>
      </span>
      <MoreMenu
        label={`${v.color.name} ${v.storage.id} options`}
        items={[
          { href: `/console/units?add=1&product=${slug}`, label: "Add a unit" },
          { href: `/console/units?status=listed&product=${slug}`, label: "Units on sale" },
        ]}
      />
    </li>
  );
}

type UnitRow = Awaited<ReturnType<typeof productUnits>>[number];

function Activity({ units, kind }: { units: UnitRow[]; kind: string }) {
  const events = units
    .flatMap((u) => [
      { at: u.addedAt, text: `${u.color} / ${u.storage} added to the lab`, serial: u.serial, who: null as string | null },
      ...(u.checkedAt ? [{ at: u.checkedAt, text: `Lab check passed, ${gradeLabel(u.grade)}${u.battery != null ? `, battery ${u.battery}%` : ""}`, serial: u.serial, who: u.checkedBy }] : []),
      ...(u.status === "sold" && u.orderId ? [{ at: u.checkedAt ?? u.addedAt, text: `Sold on order ${u.orderId}`, serial: u.serial, who: null }] : []),
    ])
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 40);
  if (events.length === 0) return <p className="card px-6 py-14 text-center text-sm text-muted">Nothing has happened to this product&apos;s units yet.</p>;
  return (
    <ol className="card flex flex-col p-5 lg:p-6">
      {events.map((e, i) => (
        <li key={i} className="relative flex gap-3 pb-5 last:pb-0">
          {i < events.length - 1 && <span className="absolute left-[15px] top-8 h-[calc(100%-28px)] w-px bg-line" aria-hidden="true" />}
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-ground text-muted">
            <Icon name={kind === "phone" ? "phone" : "laptop"} size={14} />
          </span>
          <span className="flex min-w-0 flex-col gap-0.5 pt-1 text-sm">
            <span>
              {e.text} <span className="font-mono text-xs text-muted">{e.serial}</span>
            </span>
            <span className="text-xs text-faint">
              {lagosWhen(e.at)}
              {e.who && ` · ${e.who}`}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}
