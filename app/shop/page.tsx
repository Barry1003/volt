import { Suspense } from "react";
import { connection } from "next/server";
import { Explore } from "@/components/Explore";
import { accountsEnabled } from "@/db";
import { shopProducts } from "@/lib/catalogue";
import { getStoreInfo } from "@/lib/store-server";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shop — volt.",
  description: "Browse new, UK used and refurbished phones and laptops, all checked in our own lab.",
};

export default async function ShopPage() {
  if (accountsEnabled) await connection();
  const [products, store] = await Promise.all([shopProducts(), getStoreInfo()]);
  return (
    <Suspense fallback={<div className="min-h-screen bg-ground" />}>
      <Explore products={products} shopHeroSlugs={store.shopHeroSlugs} />
    </Suspense>
  );
}
