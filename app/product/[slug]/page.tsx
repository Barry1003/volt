import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { accountsEnabled } from "@/db";
import { getProduct, products } from "@/lib/data";
import { photoOverrides } from "@/lib/photos";
import { hiddenSlugs, stockFor } from "@/lib/stock";
import { ProductView } from "./ProductView";

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = getProduct(slug);
  return { title: p ? `${p.name} — volt.` : "Product — volt." };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!getProduct(slug)) notFound();
  // With a database, stock is read on every visit; without one the page stays static.
  if (accountsEnabled) await connection();
  const [stock, hidden, photos] = await Promise.all([stockFor(slug), hiddenSlugs(), photoOverrides()]);
  return <ProductView slug={slug} stock={stock} onSale={!hidden.includes(slug)} photo={photos[slug]} />;
}
