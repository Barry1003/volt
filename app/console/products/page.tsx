import Link from "next/link";
import { PageHead } from "@/components/console/PageHead";
import { PhotoEdit } from "@/components/console/PhotoEdit";
import { PublishSwitch } from "@/components/console/StockButtons";
import { conditionLabel, naira, products } from "@/lib/data";
import { staffState } from "@/lib/staff";
import { photoOverrides, photoStore, STORAGE_VARS } from "@/lib/photos";
import { LOW_STOCK, productStock } from "@/lib/stock";

export default async function ConsoleProducts() {
  // Pages render alongside the layout, so each one checks for itself (the layout shows the lock screen).
  if ((await staffState()).state !== "staff") return null;
  const [{ by, hidden }, photos] = await Promise.all([productStock(), photoOverrides()]);
  const rows = products.map((p) => {
    const s = by[p.slug] ?? {};
    const tracked = Object.values(s).some((n) => n > 0);
    return { p, tracked, listed: s.listed ?? 0, lab: s.in_lab ?? 0, reserved: s.reserved ?? 0, sold: s.sold ?? 0, published: !hidden.has(p.slug), photo: photos[p.slug] };
  });

  return (
    <>
      <PageHead title="Products" sub="What the shop sells, and how many of each we hold" />
      <main className="flex flex-col gap-4 px-4 py-4 lg:px-8 lg:py-5">
        {photoStore === "off" && (
          <p role="status" className="card max-w-[720px] px-4 py-3 text-[13px] text-muted">
            <span className="font-bold text-ink">Photo uploads are off.</span> Add {STORAGE_VARS.join(", ")} (and optionally
            NEON_STORAGE_BUCKET) in Vercel, then redeploy.
          </p>
        )}
        <table className="card hidden w-full overflow-hidden text-left text-sm lg:table">
          <thead className="border-b border-line text-[13px] text-muted-2">
            <tr>
              <th className="px-4 py-3 font-semibold">Product</th>
              <th className="px-4 py-3 text-right font-semibold">From</th>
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
                  <PhotoEdit slug={r.p.slug} name={r.p.name} src={r.photo ?? r.p.image} custom={!!r.photo}>
                    <Link href={`/console/units?status=listed&product=${r.p.slug}`} className="flex flex-col">
                      <span className="font-semibold">{r.p.name}</span>
                      <span className="text-xs text-muted">{conditionLabel[r.p.condition]}</span>
                    </Link>
                  </PhotoEdit>
                </td>
                <td className="num px-4 py-2 text-right">{naira(r.p.price)}</td>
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
              <PhotoEdit slug={r.p.slug} name={r.p.name} src={r.photo ?? r.p.image} custom={!!r.photo} size={48}>
              <Link href={`/console/units?status=listed&product=${r.p.slug}`} className="flex min-w-0 flex-col">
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
              </Link>
              </PhotoEdit>
              <div className="flex items-center justify-between border-t border-line pt-1">
                <span className="num text-[13px] text-muted">From {naira(r.p.price)}</span>
                <PublishSwitch slug={r.p.slug} name={r.p.name} published={r.published} />
              </div>
            </li>
          ))}
        </ul>

        <p className="max-w-[640px] text-[13px] text-muted">
          A product is counted once its first unit is added. Until then it sells without a limit, as it does today. Tap a photo to
          replace it: the shop shows the new one straight away. Names and prices are still set in the code.
        </p>
      </main>
    </>
  );
}
