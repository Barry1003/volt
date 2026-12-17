import Image from "next/image";
import Link from "next/link";
import { PageHead } from "@/components/console/PageHead";
import { PriceEditor } from "@/components/console/PriceEditor";
import { PublishSwitch } from "@/components/console/StockButtons";
import { conditionLabel, products } from "@/lib/data";
import { staffState } from "@/lib/staff";
import { LOW_STOCK, priceOverrides, productStock } from "@/lib/stock";

export default async function ConsoleProducts() {
  if ((await staffState()).state !== "staff") return null;
  const [{ by, hidden }, prices] = await Promise.all([productStock(), priceOverrides()]);
  const rows = products.map((p) => {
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
      published: !hidden.has(p.slug),
      currentPrice: po?.price ?? p.price,
      currentOld: po?.old ?? p.old,
    };
  });

  return (
    <>
      <PageHead title="Products" sub="What the shop sells, and how many of each we hold" />
      <main className="flex flex-col gap-4 px-4 py-4 lg:px-8 lg:py-5">
        <table className="card hidden w-full overflow-hidden text-left text-sm lg:table">
          <thead className="border-b border-line text-[13px] text-muted-2">
            <tr>
              <th className="px-4 py-3 font-semibold">Product</th>
              <th className="px-4 py-3 font-semibold">Price</th>
              <th className="px-4 py-3 text-right font-semibold">On sale</th>
              <th className="px-4 py-3 text-right font-semibold">In the lab</th>
              <th className="px-4 py-3 text-right font-semibold">Reserved</th>
              <th className="px-4 py-3 text-right font-semibold">Sold</th>
              <th className="px-4 py-3 font-semibold">In the shop</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.p.slug} className="border-t border-line first:border-0">
                <td className="px-4 py-2">
                  <Link href={`/console/units?status=listed&product=${r.p.slug}`} className="flex items-center gap-3">
                    <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[8px] bg-plate">
                      <Image src={r.p.image} alt="" fill sizes="44px" className="object-contain p-1" />
                    </span>
                    <span className="flex flex-col">
                      <span className="font-semibold">{r.p.name}</span>
                      <span className="text-xs text-muted">{conditionLabel[r.p.condition]}</span>
                    </span>
                  </Link>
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
                      {r.listed}
                      {r.listed <= LOW_STOCK && <span className="sr-only"> (low)</span>}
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
                  <PublishSwitch slug={r.p.slug} name={r.p.name} published={r.published} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <ul className="flex flex-col gap-2.5 lg:hidden">
          {rows.map((r) => (
            <li key={r.p.slug} className="card flex flex-col gap-2 px-4 py-3">
              <Link href={`/console/units?status=listed&product=${r.p.slug}`} className="flex items-center gap-3">
                <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[8px] bg-plate">
                  <Image src={r.p.image} alt="" fill sizes="48px" className="object-contain p-1" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[15px] font-bold">{r.p.name}</span>
                  <span className="truncate text-[13px] text-muted">
                    {r.tracked ? (
                      <>
                        <span className={r.listed <= LOW_STOCK ? "font-bold text-danger" : "font-semibold text-ink"}>{r.listed} on sale</span> · {r.lab} in the lab ·{" "}
                        {r.reserved} reserved
                      </>
                    ) : (
                      "Not counted yet"
                    )}
                  </span>
                </span>
              </Link>
              <div className="flex items-center justify-between border-t border-line pt-1">
                <PriceEditor
                  slug={r.p.slug}
                  basePrice={r.p.price}
                  baseOld={r.p.old}
                  currentPrice={r.currentPrice}
                  currentOld={r.currentOld}
                />
                <PublishSwitch slug={r.p.slug} name={r.p.name} published={r.published} />
              </div>
            </li>
          ))}
        </ul>

        <p className="max-w-[640px] text-[13px] text-muted">
          A product is counted once its first unit is added. Until then it sells without a limit, as it does today. Click a price to
          change it; resetting clears the override and uses the default from the code.
        </p>
      </main>
    </>
  );
}
