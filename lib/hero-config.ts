import { conditionLabel, heroSlides, sheetFor, type Kind, type Product } from "./data";

export type HeroPoint = { x: number; y: number };
export type HeroFeature = { label: string; value: string; point: HeroPoint };
export type HeroSelection = {
  slug: string;
  image: string;
  subtitle: string;
  presentation: "studio" | "model";
  features: HeroFeature[];
};
export type HeroSlideView = HeroSelection & {
  name: string;
  brand: string;
  kind: Kind;
  price: number;
  old: number;
  condition: string;
  eyebrow: string;
};

export const MODEL_SLUGS = new Set(["iphone-15-pro-max", "galaxy-s24-ultra", "macbook-pro-14-m3"]);
export const FEATURE_OPTIONS: Record<Kind, string[]> = {
  phone: ["Camera", "Display", "Chip", "Battery", "Memory", "Storage", "Charging"],
  laptop: ["Display", "Chip", "Memory", "Storage", "Battery", "Keyboard", "Ports"],
};

const point = (x: number, y: number): HeroPoint => ({ x, y });
const defaultPoints: Record<string, HeroPoint[]> = {
  "macbook-pro-14-m3": [point(.48, .83), point(.50, .38), point(.62, .83), point(.75, .83)],
  "iphone-15-pro-max": [point(.14, .18), point(.27, .42), point(.72, .52), point(.28, .73)],
  "galaxy-s24-ultra": [point(.12, .19), point(.28, .42), point(.72, .52), point(.28, .72)],
};

/** The live shop starts with accurate product artwork. Staff can switch to an illustrated model explicitly. */
export const DEFAULT_HERO: HeroSelection[] = heroSlides.map((slide) => ({
  slug: slide.slug,
  image: slide.image,
  subtitle: slide.subtitle,
  presentation: "studio",
  features: slide.specs.map(([label, value], i) => ({ label, value, point: defaultPoints[slide.slug][i] })),
}));

const genericPoints: Record<Kind, HeroPoint[]> = {
  phone: [point(.30, .22), point(.68, .45), point(.32, .54), point(.32, .76)],
  laptop: [point(.50, .34), point(.38, .75), point(.53, .75), point(.67, .76)],
};

/** A new selection comes prefilled from the product's own spec sheet. Pins can be moved in the editor. */
export function suggestedHero(product: Product): HeroSelection {
  const specs = sheetFor(product).specs;
  const labels = product.kind === "phone" ? ["Camera", "Display", "Chip", "Battery"] : ["Display", "Chip", "Memory", "Battery"];
  const find = (label: string) => specs.find(([key]) => {
    const k = key.toLowerCase();
    return label === "Chip" ? /chip|processor|cpu/.test(k) : label === "Memory" ? /memory|ram/.test(k) : k.includes(label.toLowerCase());
  })?.[1] ?? "";
  return {
    slug: product.slug,
    image: product.image,
    subtitle: product.specs,
    presentation: "studio",
    features: labels.map((label, i) => ({ label, value: find(label), point: genericPoints[product.kind][i] })),
  };
}

export function heroSlideView(selection: HeroSelection, product: Product, index: number): HeroSlideView {
  return {
    ...selection,
    name: product.name,
    brand: product.brand,
    kind: product.kind,
    price: product.price,
    old: product.old,
    condition: conditionLabel[product.condition],
    eyebrow: `Featured #${index + 1} · ${product.kind === "phone" ? "Phones" : "Laptops"}`,
  };
}

export type HeroErrors = Record<string, string>;

export function checkHeroSelections(input: unknown, products: Product[]): { selections?: HeroSelection[]; errors: HeroErrors } {
  const errors: HeroErrors = {};
  if (!Array.isArray(input) || input.length < 1 || input.length > 5) return { errors: { form: "Choose 1 to 5 products for the homepage." } };
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const seen = new Set<string>();
  const selections: HeroSelection[] = [];
  input.forEach((row, index) => {
    const prefix = `slide${index}`;
    if (!row || typeof row !== "object") { errors[prefix] = "This slide is incomplete."; return; }
    const s = row as Partial<HeroSelection>;
    const product = bySlug.get(String(s.slug ?? ""));
    if (!product) errors[`${prefix}.slug`] = "Choose a product that is on sale.";
    if (seen.has(String(s.slug))) errors[`${prefix}.slug`] = "This product is already in the hero.";
    seen.add(String(s.slug));
    const image = String(s.image ?? "");
    const allowed = product && [product.image, ...(product.photos ?? []), ...heroSlides.filter((h) => h.slug === product.slug).map((h) => h.image)].includes(image);
    const uploaded = product && new RegExp(`^/api/photos/products/hero-${product.slug}/[a-z0-9]{8,40}\\.(webp|jpg|png|avif)$`).test(image);
    if (!allowed && !uploaded) errors[`${prefix}.image`] = "Choose one of this product's images or upload a hero image.";
    const subtitle = String(s.subtitle ?? "").trim();
    if (subtitle.length > 100) errors[`${prefix}.subtitle`] = "Keep the subtitle under 100 characters.";
    const presentation = s.presentation === "model" ? "model" : "studio";
    if (presentation === "model" && !MODEL_SLUGS.has(String(s.slug))) errors[`${prefix}.presentation`] = "This product has no illustrated model yet.";
    if (presentation === "model" && image !== heroSlides.find((h) => h.slug === s.slug)?.image) errors[`${prefix}.presentation`] = "Choose the standard image for this illustrated model.";
    const features = Array.isArray(s.features) ? s.features : [];
    if (features.length < 1 || features.length > 4) errors[`${prefix}.features`] = "Add 1 to 4 feature labels.";
    const clean: HeroFeature[] = features.slice(0, 4).map((feature, fi) => {
      const label = String(feature?.label ?? "").trim();
      const value = String(feature?.value ?? "").trim();
      const x = Number(feature?.point?.x);
      const y = Number(feature?.point?.y);
      if (!label || label.length > 24) errors[`${prefix}.feature${fi}`] = "Use a short feature name, up to 24 characters.";
      if (!value || value.length > 65) errors[`${prefix}.feature${fi}`] = "Add a feature value, up to 65 characters.";
      if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0.03 || x > .97 || y < .03 || y > .97) errors[`${prefix}.point${fi}`] = "Place this pin on the preview image.";
      return { label, value, point: { x, y } };
    });
    selections.push({ slug: String(s.slug ?? ""), image, subtitle, presentation, features: clean });
  });
  return Object.keys(errors).length ? { errors } : { selections, errors };
}
