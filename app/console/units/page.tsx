import Image from "next/image";
import Link from "next/link";
import { AddUnitForm, type ProductChoice } from "@/components/console/AddUnitForm";
import { Drawer } from "@/components/console/Drawer";
import { LabForm } from "@/components/console/LabForm";
import { PageHead } from "@/components/console/PageHead";
import { BackToLab } from "@/components/console/StockButtons";
import { Icon } from "@/components/icons";
import { getUnit, listUnits, unitCounts, type ConsoleUnit } from "@/lib/console-data";
import { getCatalogue } from "@/lib/catalogue";
import { conditionLabel, gradesFor, naira, type Product } from "@/lib/data";
import { labProgress, labSections } from "@/lib/lab";
import { lagosWhen } from "@/lib/lagos";
import { staffState } from "@/lib/staff";
import { gradeLabel, MIN_BATTERY, UNIT_STATUSES, unitLabel, unitOptions } from "@/lib/units";

type SP = { status?: string; product?: string; open?: string; add?: string };

export default async function ConsoleUnits({ searchParams }: { searchParams: Promise<SP> }) {
  // Pages render alongside the layout, so each one checks for itself (the layout shows the lock screen).
  if ((await staffState()).state !== "staff") return null;
  const [sp, products] = await Promise.all([searchParams, getCatalogue()]);
  const getProduct = (slug: string) => products.find((p) => p.slug === slug);
  const status = (UNIT_STATUSES as readonly string[]).includes(sp.status ?? "") ? sp.status! : "in_lab";
  const product = sp.product && getProduct(sp.product) ? getProduct(sp.product) : undefined;
  const [counts, rows, opened] = await Promise.all([unitCounts(product?.slug), listUnits(status, product?.slug), sp.open ? getUnit(sp.open) : null]);

  const query = (extra: Record<string, string>) => {
    const q = new URLSearchParams({ ...(status === "in_lab" ? {} : { status }), ...(product ? { product: product.slug } : {}), ...extra });
    const s = q.toString();
    return `/console/units${s ? `?${s}` : ""}`;
  };
  const here = query({});
  const tabHref = (t: string) => {
    const q = new URLSearchParams({ ...(t === "in_lab" ? {} : { status: t }), ...(product ? { product: product.slug } : {}) }).toString();
    return `/console/units${q ? `?${q}` : ""}`;
  };
  const choices: ProductChoice[] = products.map((p) => {
    const o = unitOptions(p);
    return {
      slug: p.slug,
      name: p.name,
      brand: p.brand,
      kind: p.kind,
      image: p.image,
      condition: conditionLabel[p.condition],
      colors: p.colors.filter((c) => o.colors.includes(c.name)),
      storages: o.storages,
      grades: gradesFor(p.condition).map((g) => ({ id: g.id, label: g.label, note: g.note })),
    };
  });

  return (
    <>
      <PageHead title="Units" sub="Every device we hold, one row each">
        <Link href={query({ add: "1" })} scroll={false} className="btn btn-primary min-h-11 shrink-0 px-4 text-sm">
          <Icon name="plus" size={16} strokeWidth={2} />
          Add a unit
        </Link>
      </PageHead>
      <nav aria-label="Unit status" className="mt-4 flex gap-1.5 overflow-x-auto border-b border-line px-4 pb-3 lg:px-6">
        {UNIT_STATUSES.map((t) => {
          const on = t === status;
          return (
            <Link
              key={t}
              href={tabHref(t)}
              aria-current={on ? "page" : undefined}
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-3 text-[13px] font-medium transition-colors ${on ? "border-ink bg-ink text-on-ink" : "border-line bg-surface text-muted hover:border-ink/20 hover:text-ink"}`}
            >
              {unitLabel(t)}
              <span className={`num text-xs ${on ? "text-on-ink/60" : "text-faint"}`}>{counts[t]}</span>
            </Link>
          );
        })}
        {product && (
          <Link href={`/console/units${status === "in_lab" ? "" : `?status=${status}`}`} className="chip ml-auto flex min-h-10 shrink-0 items-center gap-1.5 px-3 text-[13px] font-semibold">
            {product.name}
            <Icon name="x" size={14} />
            <span className="sr-only">Show all products</span>
          </Link>
        )}
      </nav>

      <main className="px-4 py-4 lg:px-6 lg:py-5">
        {rows.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
            <p className="text-sm font-medium text-muted">
              {status === "in_lab" ? "Nothing is waiting in the lab." : `No units are ${unitLabel(status).toLowerCase()}${product ? ` for ${product.name}` : ""}.`}
            </p>
            {status === "in_lab" && (
              <Link href={query({ add: "1" })} scroll={false} className="btn btn-outline min-h-11 px-4 text-sm">
                Add a unit
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="card hidden overflow-hidden lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-ground/50">
                <tr>
                  <th className="px-4 py-3 text-xs font-medium text-muted">IMEI or serial</th>
                  <th className="px-4 py-3 text-xs font-medium text-muted">Product</th>
                  <th className="px-4 py-3 text-xs font-medium text-muted">Grade</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-muted">Battery</th>
                  <th className="px-4 py-3 text-xs font-medium text-muted">{status === "in_lab" ? "Lab check" : status === "listed" ? "Checked" : "Order"}</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-muted">Cost</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((u) => {
                  const p = getProduct(u.slug);
                  return (
                    <tr key={u.id} className={`border-t border-line first:border-0 transition-colors hover:bg-ground/50 ${sp.open === u.id ? "bg-ground/50" : ""}`}>
                      <td className="px-4 py-2.5">
                        <Link href={query({ open: u.id })} scroll={false} className="flex flex-col">
                          <span className="font-mono text-[13px] font-medium">{u.serial}</span>
                          <span className="text-xs text-muted">Added {lagosWhen(u.addedAt)}</span>
                        </Link>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="flex flex-col">
                          <span className="font-semibold">{p?.name ?? u.slug}</span>
                          <span className="text-xs text-muted">
                            {u.color} · {u.storage}
                          </span>
                        </span>
                      </td>
                      <td className="px-4 py-2.5">{gradeLabel(u.grade)}</td>
                      <td className="num px-4 py-2.5 text-right">{u.battery != null ? `${u.battery}%` : "–"}</td>
                      <td className="px-4 py-2.5">
                        <Link href={query({ open: u.id })} scroll={false} className="flex items-center justify-between gap-2">
                          <ThirdCell u={u} p={getProduct(u.slug)} />
                          <Icon name="right" size={16} className="text-muted-2" />
                        </Link>
                      </td>
                      <td className="num px-4 py-2.5 text-right text-muted">{u.cost != null ? naira(u.cost) : "–"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>

            <ul className="flex flex-col gap-2.5 lg:hidden">
              {rows.map((u) => {
                const p = getProduct(u.slug);
                return (
                  <li key={u.id}>
                    <Link href={query({ open: u.id })} scroll={false} className="card flex flex-col gap-1.5 px-4 py-3.5">
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[13px] font-medium">{u.serial}</span>
                        <span className="text-[13px] text-muted">
                          <ThirdCell u={u} p={getProduct(u.slug)} />
                        </span>
                      </span>
                      <span className="truncate text-[15px] font-bold">{p?.name ?? u.slug}</span>
                      <span className="truncate text-[13px] text-muted">
                        {gradeLabel(u.grade)} · {u.color} · {u.storage}
                        {u.battery != null ? ` · ${u.battery}%` : ""}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </main>

      {sp.add && (
        <Drawer title="Add a unit" closeHref={here}>
          <AddUnitForm products={choices} initialSlug={product?.slug} closeHref={here} />
        </Drawer>
      )}
      {!sp.add && opened && <UnitDrawer u={opened} p={getProduct(opened.slug)} closeHref={here} />}
    </>
  );
}

function ThirdCell({ u, p }: { u: ConsoleUnit; p?: Product }) {
  if (u.status === "in_lab" && p) {
    const { done, total } = labProgress(p.kind, u.checks);
    return <span className="num">{done === 0 ? "Not started" : `${done} of ${total}`}</span>;
  }
  if (u.status === "listed") return <span>{u.checkedAt ? lagosWhen(u.checkedAt) : "–"}</span>;
  return <span className="font-mono text-[13px]">{u.orderId ?? "–"}</span>;
}

function UnitDrawer({ u, p, closeHref }: { u: NonNullable<Awaited<ReturnType<typeof getUnit>>>; p?: Product; closeHref: string }) {
  if (!p) return null;
  const grades = gradesFor(p.condition).map((g) => ({ id: g.id, label: g.label, min: MIN_BATTERY[g.id] }));

  return (
    <Drawer title={u.serial} closeHref={closeHref}>
      <div className="flex flex-col gap-5 text-sm">
        <div className="flex items-center gap-3">
          <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[10px] bg-plate">
            <Image src={p.image} alt="" fill sizes="56px" className="object-contain p-1" />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-[15px] font-bold">{p.name}</span>
            <span className="truncate text-[13px] text-muted">
              {u.color} · {u.storage} · {unitLabel(u.status)}
            </span>
          </span>
        </div>

        {u.status === "in_lab" ? (
          <LabForm key={u.id} id={u.id} sections={labSections(p.kind)} grades={grades} initial={{ checks: u.checks, battery: u.battery, grade: u.grade, notes: u.notes ?? "" }} />
        ) : (
          <>
            <dl className="card divide-y divide-line">
              <Fact k="Grade" v={gradeLabel(u.grade)} />
              <Fact k="Battery health" v={u.battery != null ? `${u.battery}%` : "Sealed"} />
              <Fact k="Lab check" v={u.checkedAt ? `${lagosWhen(u.checkedAt)}${u.checkedBy ? ` · ${u.checkedBy}` : ""}` : "–"} />
              {u.cost != null && <Fact k="What we paid" v={naira(u.cost)} />}
              {u.orderId && (
                <div className="flex items-center justify-between gap-3 px-3.5 py-3">
                  <dt className="text-muted">{u.status === "sold" ? "Sold on" : "Held for"}</dt>
                  <dd>
                    <Link href={`/console/orders?${new URLSearchParams({ ...(u.orderStatus && u.orderStatus !== "placed" ? { status: u.orderStatus } : {}), open: u.orderId })}`} className="font-mono text-[13px] font-medium underline decoration-line underline-offset-4">
                      {u.orderId}
                    </Link>
                  </dd>
                </div>
              )}
            </dl>
            {u.notes && (
              <section className="flex flex-col gap-1.5">
                <h3 className="text-[13px] font-bold text-muted-2">Marks and notes</h3>
                <p className="text-[15px] text-ink-2">{u.notes}</p>
              </section>
            )}
            {u.status === "listed" && <BackToLab id={u.id} />}
            {u.status === "reserved" && <p className="text-[13px] text-muted">To put it back on sale, release it from its order.</p>}
          </>
        )}
      </div>
    </Drawer>
  );
}

function Fact({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3.5 py-3">
      <dt className="text-muted">{k}</dt>
      <dd className="num text-right font-semibold">{v}</dd>
    </div>
  );
}
