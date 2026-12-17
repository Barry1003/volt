import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { accountsEnabled } from "@/db";
import { shopProducts } from "@/lib/catalogue";
import { naira, type Product } from "@/lib/data";
import { WebsiteHeader } from "@/components/website/WebsiteHeader";
import { WebsiteFooter } from "@/components/website/WebsiteFooter";
import { HomeClient } from "@/components/website/HomeClient";

export default async function HomePage() {
  if (accountsEnabled) await connection();
  let products: Product[] = [];
  try { products = await shopProducts(); } catch { /* graceful degradation */ }
  const featured = products.slice(0, 4);
  const phones = products.filter((p) => p.kind === "phone").slice(0, 3);
  const laptops = products.filter((p) => p.kind === "laptop").slice(0, 3);

  return (
    <>
      <WebsiteHeader />
      <HomeClient
        featured={featured.map((p) => ({ slug: p.slug, name: p.name, brand: p.brand, price: p.price, old: p.old, image: p.image, condition: p.condition, specs: p.specs, kind: p.kind }))}
        phones={phones.map((p) => ({ slug: p.slug, name: p.name, price: p.price, image: p.image }))}
        laptops={laptops.map((p) => ({ slug: p.slug, name: p.name, price: p.price, image: p.image }))}
      />
      <WebsiteFooter />
    </>
  );
}
