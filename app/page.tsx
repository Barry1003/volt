import { Suspense } from "react";
import { connection } from "next/server";
import { Explore } from "@/components/Explore";
import { accountsEnabled } from "@/db";
import { photoOverrides } from "@/lib/photos";
import { hiddenSlugs } from "@/lib/stock";

export default async function Home() {
  // Listings taken off sale in the console are left out, so with a database this is read per visit.
  if (accountsEnabled) await connection();
  const [hidden, photos] = await Promise.all([hiddenSlugs(), photoOverrides()]);
  return (
    <Suspense fallback={<div className="min-h-screen bg-ground" />}>
      <Explore hidden={hidden} photos={photos} />
    </Suspense>
  );
}
