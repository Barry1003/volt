import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { accountsEnabled } from "@/db";
import { conditionLabel, getProduct, naira, products } from "@/lib/data";
import { hiddenSlugs, priceOverrides, stockFor } from "@/lib/stock";
import { ProductView } from "./ProductView";

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

const BASE = "https://voltt.store";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = getProduct(slug);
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
  const p = getProduct(slug);
  if (!p) notFound();
  // With a database, stock is read on every visit; without one the page stays static.
  if (accountsEnabled) await connection();
  const [stock, hidden, prices] = await Promise.all([stockFor(slug), hiddenSlugs(), priceOverrides()]);
  const po = prices[slug];
  const displayPrice = po?.price ?? p.price;

  const categoryLabel = p.kind === "phone" ? "Phones" : "Laptops";
  const categoryHref = `/?cat=${p.kind === "phone" ? "phones" : "laptops"}`;

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: `${conditionLabel[p.condition]} ${p.name} — ${p.specs}`,
    image: `${BASE}${p.image}`,
    brand: { "@type": "Brand", name: p.brand },
    url: `${BASE}/product/${p.slug}`,
    offers: {
      "@type": "Offer",
      price: displayPrice,
      priceCurrency: "NGN",
      availability: "https://schema.org/InStock",
      itemCondition:
        p.condition === "NEW"
          ? "https://schema.org/NewCondition"
          : p.condition === "REFURBISHED"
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
      { "@type": "ListItem", position: 3, name: p.name, item: `${BASE}/product/${p.slug}` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <ProductView slug={slug} stock={stock} onSale={!hidden.includes(slug)} priceOverride={po} />
    </>
  );
}
