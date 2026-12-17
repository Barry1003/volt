import { Suspense } from "react";
import { connection } from "next/server";
import { Explore } from "@/components/Explore";
import { accountsEnabled } from "@/db";
import { hiddenSlugs, priceOverrides } from "@/lib/stock";

export default async function Home() {
  if (accountsEnabled) await connection();
  const [hidden, prices] = await Promise.all([hiddenSlugs(), priceOverrides()]);
  return (
    <Suspense fallback={<div className="min-h-screen bg-ground" />}>
      <Explore hidden={hidden} prices={prices} />
    </Suspense>
  );
}
