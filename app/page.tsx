import { Suspense } from "react";
import { connection } from "next/server";
import { Explore } from "@/components/Explore";
import { accountsEnabled } from "@/db";
import { shopProducts } from "@/lib/catalogue";

export default async function Home() {
  // Products added, photographed or taken off sale in the console show straight away, so with a database this is read per visit.
  if (accountsEnabled) await connection();
  const products = await shopProducts();
  return (
    <Suspense fallback={<div className="min-h-screen bg-ground" />}>
      <Explore products={products} />
    </Suspense>
  );
}
