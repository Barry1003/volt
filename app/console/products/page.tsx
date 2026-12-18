import Link from "next/link";
import { StorageOff } from "@/components/console/StorageOff";
import { ProductGrid, type ProductCard } from "@/components/console/ProductGrid";
import { IconTile } from "@/components/console/ui";
import { Icon } from "@/components/icons";
import { getCatalogue } from "@/lib/catalogue";
import { conditionLabel, gradePrice, gradesFor, photosOf, storagesFor } from "@/lib/data";
import { photoStore } from "@/lib/photos";
import { staffState } from "@/lib/staff";
import { priceOverrides, productStock } from "@/lib/stock";
import { getLowStock } from "@/lib/store-server";

export default async function ConsoleProducts({ searchParams }: { searchParams: Promise<{ added?: string }> }) {
  // Pages render alongside the layout, so each one checks for itself (the layout shows the lock screen).
  if ((await staffState()).state !== "staff") return null;
  const [{ by }, catalogue, prices, sp, low] = await Promise.all([productStock(), getCatalogue(), priceOverrides(), searchParams, getLowStock()]);
  const cards: ProductCard[] = catalogue.map((p) => {
    const s = by[p.slug] ?? {};
    const po = prices[p.slug];
    const price = po?.price ?? p.price;
    const storages = storagesFor(p);
    const grades = gradesFor(p.condition);
    const cheapest = Math.min(...grades.map((g) => gradePrice({ price, goodOff: p.goodOff }, g.id)));
    const dearest = Math.max(...grades.map((g) => gradePrice({ price, goodOff: p.goodOff }, g.id))) + Math.max(0, ...storages.map((x) => x.delta));
    return {
      slug: p.slug,
      name: p.name,
      brand: p.brand,
      kind: p.kind,
      condition: conditionLabel[p.condition],
      photo: photosOf(p)[0],
      photoCount: p.photos?.length ?? 0,
      published: p.published,
      custom: !!p.custom,
      tags: [p.kind === "phone" ? "Phone" : "Laptop", conditionLabel[p.condition], ...storages.map((x) => x.id)],
      variants: p.colors.length * storages.length,
      basePrice: p.price,
      baseOld: p.old,
      price,
      old: po?.old ?? p.old,
      priceRange: [cheapest, dearest],
      tracked: Object.values(s).some((n) => n > 0),
      listed: s.listed ?? 0,
      lab: s.in_lab ?? 0,
      reserved: s.reserved ?? 0,
      sold: s.sold ?? 0,
    };
  });
  const added = sp.added ? catalogue.find((p) => p.slug === sp.added) : undefined;

  return (
    <main className="flex flex-col gap-6 px-4 py-5 lg:px-8 lg:py-7">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-dashed border-line pb-6">
        <div className="flex items-center gap-4">
          <IconTile name="box" size="lg" />
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-2xl font-bold tracking-[-0.02em]">Products</h1>
            <p className="text-sm text-muted">Every product with its prices, variants and how many we hold.</p>
          </div>
        </div>
        <Link href="/console/products/new" className="btn btn-primary px-4">
          <Icon name="plus" size={16} strokeWidth={2} />
          New product
        </Link>
      </div>
      {photoStore === "off" && <StorageOff />}
      {added && (
        <div role="status" className="card flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm">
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
      <ProductGrid products={cards} low={low} />
    </main>
  );
}
