import "server-only";

import { accountsEnabled, getDb } from "@/db";
import { DEFAULT_HERO, checkHeroSelections, heroSlideView, suggestedHero, type HeroSelection, type HeroSlideView } from "./hero-config";
import type { Product } from "./data";
import { safeRead } from "./stock";

/** Hero choices saved by staff, or the built-in selection until they save. */
export async function getHeroSelections(products: Product[]): Promise<HeroSelection[]> {
  const available = new Set(products.map((p) => p.slug));
  const defaults = DEFAULT_HERO.filter((s) => available.has(s.slug));
  const fallback = defaults.length ? defaults : products[0] ? [suggestedHero(products[0])] : [];
  if (!accountsEnabled) return fallback;
  const raw = await safeRead("heroSlides", null, async () => (await getDb()).storeSettings.findUnique({ where: { id: 1 }, select: { heroSlides: true } }));
  if (!raw?.heroSlides) return fallback;
  const visible = Array.isArray(raw.heroSlides) ? raw.heroSlides.filter((s) => !!s && typeof s === "object" && "slug" in s && available.has(String(s.slug))) : [];
  const checked = checkHeroSelections(visible, products);
  return checked.selections ?? fallback;
}

export async function getHeroSlides(products: Product[]): Promise<HeroSlideView[]> {
  const choices = await getHeroSelections(products);
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  return choices.flatMap((choice, index) => {
    const product = bySlug.get(choice.slug);
    if (!product) return [];
    return [heroSlideView(choice, product, index)];
  });
}
