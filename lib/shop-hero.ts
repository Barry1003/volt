import { conditionLabel, details, heroSlides, type HeroSlide, type Product } from "./data";

export const DEFAULT_SHOP_HERO_SLUGS = ["macbook-pro-14-m3", "iphone-15-pro-max", "galaxy-s24-ultra"];
export const MAX_SHOP_HERO_ITEMS = 5;

/** The carousel reflects the current product record, including staff-uploaded cover photos and edited specs. */
export function shopHeroSlides(products: Product[], chosen: string[]): HeroSlide[] {
  const bySlug = new Map(products.map((product) => [product.slug, product]));
  const selected = chosen.length ? chosen : DEFAULT_SHOP_HERO_SLUGS;
  return selected.flatMap((slug, index) => {
    const product = bySlug.get(slug);
    if (!product) return [];
    const launch = heroSlides.find((slide) => slide.slug === slug);
    const specs = product.sheet?.specs?.length ? product.sheet.specs : details[slug]?.specs ?? launch?.specs ?? [];
    return [{
      slug,
      eyebrow: `Featured #${index + 1} · ${product.kind === "phone" ? "Phones" : "Laptops"}`,
      name: product.name,
      subtitle: [product.colors[0]?.name, product.storage].filter(Boolean).join(" · "),
      condition: `${conditionLabel[product.condition]} · ${product.condition === "NEW" ? "1-year" : "6-month"} warranty`,
      price: product.price,
      old: product.old,
      image: product.photos?.[0] ?? launch?.image ?? product.image,
      glow: launch?.glow ?? "#C8F542",
      specs: specs.slice(0, 4),
    }];
  });
}
