import { HeroEditor } from "@/components/console/HeroEditor";
import { SettingsBack } from "@/components/console/SettingsNav";
import { shopProducts } from "@/lib/catalogue";
import { getHeroSelections } from "@/lib/hero-server";
import { staffState } from "@/lib/staff";

export default async function HomepageSettings() {
  if ((await staffState()).state !== "staff") return null;
  const products = await shopProducts();
  const selections = await getHeroSelections(products);
  return <>
    <SettingsBack />
    {products.length ? <HeroEditor products={products} initial={selections} /> : <p className="text-sm text-muted">Put a product on sale before choosing homepage slides.</p>}
  </>;
}
