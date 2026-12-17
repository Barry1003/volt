import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { accountsEnabled } from "@/db";
import { findProduct, getCatalogue, strip } from "@/lib/catalogue";
import { conditionLabel, naira, products } from "@/lib/data";
import { priceOverrides, stockFor } from "@/lib/stock";
import { ProductView } from "./ProductView";

// Built-in products are prerendered; ones added in the console are rendered when first asked for.
export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

const BASE = "https://voltt.store";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (accountsEnabled) await connection();
  const p = await findProduct(slug);
  if (!p) return { title: "Product — volt." };
  const description = `${conditionLabel[p.condition]} ${p.name} — ${p.specs}. ${naira(p.price)} at volt.`;
  return {
    title: `${p.name} — volt.`,
    description,
    openGraph: {
      title: `${p.name} — volt.`,
      description,
      siteName: "volt.",
      type: "website",
      images: [{ url: p.image, alt: p.name }],
      url: `${BASE}/product/${p.slug}`,
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // With a database, stock, photos and console products are read on every visit; without one the page stays static.
  if (accountsEnabled) await connection();
  const [all, stock, prices] = await Promise.all([getCatalogue(), stockFor(slug), priceOverrides()]);
  const entry = all.find((p) => p.slug === slug);
  if (!entry) notFound();
  const base = strip(entry);
  const po = prices[slug];
  const product = po ? { ...base, price: po.price, old: po.old } : base;
  const onSale = all.filter((p) => p.published && p.slug !== slug).map(strip);
  const related = onSale.filter((x) => x.kind === product.kind).concat(onSale.filter((x) => x.kind !== product.kind)).slice(0, 4);

  const displayPrice = po?.price ?? product.price;
  const categoryLabel = product.kind === "phone" ? "Phones" : "Laptops";
  const categoryHref = `/?cat=${product.kind === "phone" ? "phones" : "laptops"}`;

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: `${conditionLabel[product.condition]} ${product.name} — ${product.specs}`,
    image: `${BASE}${product.image}`,
    brand: { "@type": "Brand", name: product.brand },
    url: `${BASE}/product/${product.slug}`,
    offers: {
      "@type": "Offer",
      price: displayPrice,
      priceCurrency: "NGN",
      availability: "https://schema.org/InStock",
      itemCondition:
        product.condition === "NEW"
          ? "https://schema.org/NewCondition"
          : product.condition === "REFURBISHED"
            ? "https://schema.org/RefurbishedCondition"
            : "https://schema.org/UsedCondition",
      seller: { "@type": "Organization", name: "volt." },
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: BASE },
      { "@type": "ListItem", position: 2, name: categoryLabel, item: `${BASE}${categoryHref}` },
      { "@type": "ListItem", position: 3, name: product.name, item: `${BASE}/product/${product.slug}` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <ProductView product={product} related={related} stock={stock} onSale={entry.published} />
    </>
  );
}
