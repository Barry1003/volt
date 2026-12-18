import Image from "next/image";
import Link from "next/link";
import { PageHead } from "@/components/console/PageHead";
import { StorageOff } from "@/components/console/StorageOff";
import { PriceEditor } from "@/components/console/PriceEditor";
import { PublishSwitch } from "@/components/console/StockButtons";
import { Icon } from "@/components/icons";
import { getCatalogue, type CatalogueEntry } from "@/lib/catalogue";
import { conditionLabel, naira, photosOf } from "@/lib/data";
import { photoStore } from "@/lib/photos";
import { staffState } from "@/lib/staff";
import { LOW_STOCK, priceOverrides, productStock } from "@/lib/stock";

export default async function ConsoleProducts({ searchParams }: { searchParams: Promise<{ added?: string }> }) {
  // Pages render alongside the layout, so each one checks for itself (the layout shows the lock screen).
  if ((await staffState()).state !== "staff") return null;
  const [{ by }, catalogue, prices, sp] = await Promise.all([productStock(), getCatalogue(), priceOverrides(), searchParams]);
  const rows = catalogue.map((p) => {
    const s = by[p.slug] ?? {};
    const tracked = Object.values(s).some((n) => n > 0);
    const po = prices[p.slug];
    return {
      p,
      tracked,
      listed: s.listed ?? 0,
      lab: s.in_lab ?? 0,
      reserved: s.reserved ?? 0,
      sold: s.sold ?? 0,
      currentPrice: po?.price ?? p.price,
      currentOld: po?.old ?? p.old,
    };
  });
  const added = sp.added ? catalogue.find((p) => p.slug === sp.added) : undefined;

  return (
    <>
      <PageHead title="Products" sub="What the shop sells, and how many of each we hold">
        <Link href="/console/products/new" className="btn btn-primary min-h-11 shrink-0 px-4 text-sm">
          <Icon name="plus" size={16} strokeWidth={2} />
          New product
        </Link>
      </PageHead>
      <main className="flex flex-col gap-4 px-4 py-4 lg:px-6 lg:py-5">
        {photoStore === "off" && <StorageOff />}
        {added && (
          <div role="status" className="card flex flex-wrap items-center gap-x-4 gap-y-2 border-ink px-4 py-3 text-sm">
            <span className="flex items-center gap-2 font-bold">
              <span className="grid h-5 w-5 place-items-center rounded-full bg-success text-on-ink">
                <Icon name="check" size={12} strokeWidth={2.6} />
              </span>
              {added.name} is in the shop.
            </span>
            <span className="flex gap-4 text-[13px]">
              <Link href={`/product/${added.slug}`} target="_blank" className="font-bold text-accent">
                See it ↗
              </Link>
              <Link href={`/console/units?add=1&product=${added.slug}`} className="font-bold text-accent">
                Add its first unit
              </Link>
            </span>
          </div>
        )}

        <div className="card hidden overflow-hidden lg:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-ground/50">
            <tr>
              <th className="px-4 py-3 text-xs font-medium text-muted">Product</th>
              <th className="px-4 py-3 text-xs font-medium text-muted">Price</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-muted">On sale</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-muted">In the lab</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-muted">Reserved</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-muted">Sold</th>
              <th className="px-4 py-3 text-xs font-medium text-muted">In the shop</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.p.slug} className="border-t border-line first:border-0 transition-colors hover:bg-ground/50">
                <td className="px-4 py-2">
                  <ProductCell p={r.p} />
                </td>
                <td className="px-4 py-2">
                  <PriceEditor
                    slug={r.p.slug}
                    basePrice={r.p.price}
                    baseOld={r.p.old}
                    currentPrice={r.currentPrice}
                    currentOld={r.currentOld}
                  />
                </td>
                {r.tracked ? (
                  <>
                    <td className={`num px-4 py-2 text-right font-bold ${r.listed <= LOW_STOCK ? "text-danger" : ""}`}>
                      <Link href={`/console/units?status=listed&product=${r.p.slug}`} className="hover:underline">
                        {r.listed}
                        {r.listed <= LOW_STOCK && <span className="sr-only"> (low)</span>}
                      </Link>
                    </td>
                    <td className="num px-4 py-2 text-right">{r.lab}</td>
                    <td className="num px-4 py-2 text-right">{r.reserved}</td>
                    <td className="num px-4 py-2 text-right text-muted">{r.sold}</td>
                  </>
                ) : (
                  <td colSpan={4} className="px-4 py-2 text-right text-[13px] text-muted">
                    Not counted yet ·{" "}
                    <Link href={`/console/units?add=1&product=${r.p.slug}`} scroll={false} className="font-bold text-accent">
                      Add its first unit
                    </Link>
                  </td>
                )}
                <td className="px-4 py-1">
                  <PublishSwitch slug={r.p.slug} name={r.p.name} published={r.p.published} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>

        <ul className="flex flex-col gap-2.5 lg:hidden">
          {rows.map((r) => (
            <li key={r.p.slug} className="card flex flex-col gap-2 px-4 py-3">
              <ProductCell p={r.p} size={52} />
              <span className="text-[13px] text-muted">
                {r.tracked ? (
                  <>
                    <span className={r.listed <= LOW_STOCK ? "font-bold text-danger" : "font-semibold text-ink"}>{r.listed} on sale</span> · {r.lab} in the lab ·{" "}
                    {r.reserved} reserved
                  </>
                ) : (
                  "Not counted yet"
                )}
              </span>
              <div className="flex items-center justify-between border-t border-line pt-1">
                <PriceEditor
                  slug={r.p.slug}
                  basePrice={r.p.price}
                  baseOld={r.p.old}
                  currentPrice={r.currentPrice}
                  currentOld={r.currentOld}
                />
                <PublishSwitch slug={r.p.slug} name={r.p.name} published={r.p.published} />
              </div>
            </li>
          ))}
        </ul>

        <p className="max-w-[640px] text-[13px] text-muted">
          Tap a product to change its photos, prices, colours or specs: the shop shows the changes as soon as they are saved. A product is counted once its
          first unit is added; until then it sells without a limit.
        </p>
      </main>
    </>
  );
}

/** Photo, name and photo count; the whole thing opens the product's editor. */
function ProductCell({ p, size = 44 }: { p: CatalogueEntry; size?: number }) {
  const n = p.photos?.length ?? 0;
  return (
    <Link href={`/console/products/${p.slug}`} className="group flex min-w-0 items-center gap-3">
      <span style={{ width: size, height: size }} className="relative shrink-0 overflow-hidden rounded-[8px] bg-plate ring-1 ring-line">
        <Image src={photosOf(p)[0]} alt="" fill sizes={`${size}px`} className="object-contain p-1" />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-semibold group-hover:underline">{p.name}</span>
        <span className="truncate text-xs text-muted">
          {conditionLabel[p.condition]} · {n > 1 ? `${n} photos` : n === 1 ? "1 photo · add the other sides" : p.custom ? "No photos yet" : "Built-in photo"}
          {p.custom && " · Added here"}
        </span>
      </span>
    </Link>
  );
}
