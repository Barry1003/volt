import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/console/PageHead";
import { ProductForm } from "@/components/console/ProductForm";
import { Icon } from "@/components/icons";
import { getDb } from "@/db";
import { findProduct } from "@/lib/catalogue";
import { products as builtIn } from "@/lib/data";
import { draftFrom } from "@/lib/product-draft";
import { staffState } from "@/lib/staff";
import { StorageOff } from "@/components/console/StorageOff";
import { photoStore } from "@/lib/photos";

export default async function EditProduct({ params }: { params: Promise<{ slug: string }> }) {
  if ((await staffState()).state !== "staff") return null;
  const { slug } = await params;
  const p = await findProduct(slug);
  if (!p) notFound();
  const db = await getDb();
  const [listing, row, units] = await Promise.all([
    db.listing.findUnique({ where: { slug }, select: { photos: true } }),
    db.product.findUnique({ where: { slug }, select: { slug: true } }),
    db.unit.count({ where: { slug } }),
  ]);
  const original = builtIn.find((b) => b.slug === slug);
  return (
    <>
      <PageHead title={p.name} sub={p.published ? "On sale in the shop" : "Off sale: customers can't see it"}>
        <Link href={`/console/products/${slug}`} aria-label="Back to the product" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line bg-surface transition-colors hover:bg-ground lg:hidden">
          <Icon name="x" size={18} />
        </Link>
      </PageHead>
      {photoStore === "off" && <StorageOff />}
      <ProductForm
        initial={draftFrom(p, listing?.photos ?? [])}
        slug={slug}
        builtIn={!!original}
        edited={!!row}
        unitCount={units}
        builtInImage={original?.image}
      />
    </>
  );
}
