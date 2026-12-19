import { ShopHeroForm } from "@/components/console/ShopHeroForm";
import { SettingsBack } from "@/components/console/SettingsNav";
import { getCatalogue } from "@/lib/catalogue";
import { shopHeroSlides } from "@/lib/shop-hero";
import { staffState } from "@/lib/staff";
import { getStoreInfo } from "@/lib/store-server";

export default async function ShopShowcaseSettings() {
  if ((await staffState()).state !== "staff") return null;
  const [catalogue, store] = await Promise.all([getCatalogue(), getStoreInfo()]);
  const products = catalogue.filter((p) => p.published).map((p) => ({ slug: p.slug, name: p.name, brand: p.brand, image: shopHeroSlides([p], [p.slug])[0].image, kind: p.kind }));
  return <>
    <SettingsBack />
    <section aria-labelledby="shop-hero-h" className="card flex flex-col gap-4 p-4 lg:p-5">
      <div className="flex flex-col gap-0.5">
        <h2 id="shop-hero-h" className="text-lg font-semibold">Shop featured items</h2>
        <p className="text-sm text-muted">Choose and order the products in the rotating showcase at the top of the shop. Product photos, prices and features come from each product’s editor.</p>
      </div>
      <ShopHeroForm initial={store.shopHeroSlugs} products={products} />
    </section>
  </>;
}
