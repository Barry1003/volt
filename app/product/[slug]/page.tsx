import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { accountsEnabled } from "@/db";
import { findProduct, getCatalogue, strip } from "@/lib/catalogue";
import { products } from "@/lib/data";
import { stockFor } from "@/lib/stock";
import { ProductView } from "./ProductView";

// Built-in products are prerendered; ones added in the console are rendered when first asked for.
export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (accountsEnabled) await connection();
  const p = await findProduct(slug);
  return { title: p ? `${p.name} — volt.` : "Product — volt." };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // With a database, stock, photos and console products are read on every visit; without one the page stays static.
  if (accountsEnabled) await connection();
  const [all, stock] = await Promise.all([getCatalogue(), stockFor(slug)]);
  const entry = all.find((p) => p.slug === slug);
  if (!entry) notFound();
  const product = strip(entry);
  const onSale = all.filter((p) => p.published && p.slug !== slug).map(strip);
  const related = onSale.filter((x) => x.kind === product.kind).concat(onSale.filter((x) => x.kind !== product.kind)).slice(0, 4);
  return <ProductView product={product} related={related} stock={stock} onSale={entry.published} />;
}
