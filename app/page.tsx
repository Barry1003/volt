import { connection } from "next/server";
import { accountsEnabled } from "@/db";
import { shopProducts } from "@/lib/catalogue";
import { WebsiteHeader } from "@/components/website/WebsiteHeader";
import { WebsiteFooter } from "@/components/website/WebsiteFooter";
import { HomeClient } from "@/components/website/HomeClient";

export default async function Home() {
  if (accountsEnabled) await connection();
  const products = await shopProducts();
  const featured = products.slice(0, 4);

  return (
    <>
      <WebsiteHeader />
      <HomeClient
        featured={featured.map((p) => ({
          slug: p.slug,
          name: p.name,
          brand: p.brand,
          price: p.price,
          old: p.old,
          image: p.image,
          condition: p.condition,
          specs: p.specs,
          kind: p.kind,
        }))}
      />
      <WebsiteFooter />
    </>
  );
}
