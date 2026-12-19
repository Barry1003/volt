import "server-only";
import { cache } from "react";
import { accountsEnabled, getDb } from "@/db";
import { products as builtIn, type Color, type Condition, type Kind, type Product, type Storage } from "./data";
import { photoUrl } from "./photo-rules";
import { safeRead } from "./stock";

/**
 * Everything the shop sells: the built-in products from lib/data.ts plus the ones staff added in the console,
 * with the photos uploaded for each. Without a database (or if it can't be read) it is just the built-in ones.
 */

export type CatalogueEntry = Product & { published: boolean };

type Row = {
  slug: string;
  kind: string;
  brand: string;
  name: string;
  condition: string;
  price: number;
  old: number | null;
  goodOff: number;
  storages: unknown;
  colors: unknown;
  specs: unknown;
  box: unknown;
};

/** A console product as the shop's Product. `image` is filled in from its photos (or a plain placeholder). */
export function fromRow(r: Row, photos: string[] = []): Product {
  const storages = (r.storages as Storage[]) ?? [];
  return {
    slug: r.slug,
    kind: r.kind as Kind,
    brand: r.brand,
    name: r.name,
    specs: specLine(r.specs as [string, string][], storages),
    price: r.price,
    old: r.old ?? r.price,
    condition: r.condition as Condition,
    storage: storages[0]?.id ?? "",
    storages,
    colors: (r.colors as Color[]) ?? [],
    image: photos[0] ?? PLACEHOLDER,
    photos: photos.length ? photos : undefined,
    goodOff: r.goodOff,
    sheet: { specs: (r.specs as [string, string][]) ?? [], box: (r.box as string[]) ?? [] },
    custom: true,
  };
}

/** Shown until a console product has a photo. */
export const PLACEHOLDER = "/products/placeholder.svg";

/** The one-line summary on cards: the first storage and the first two spec values, like "256GB · A17 Pro · 6.7"". */
function specLine(specs: [string, string][] = [], storages: Storage[] = []) {
  const parts = [storages[0]?.id, ...specs.slice(0, 2).map(([, v]) => v.split(",")[0])].filter(Boolean) as string[];
  return parts.join(" · ");
}

/** Every product, on sale or not: console products (newest first), then the built-in ones. */
export const getCatalogue = cache(async (): Promise<CatalogueEntry[]> => {
  if (!accountsEnabled) return builtIn.map((p) => ({ ...p, published: true }));
  return safeRead(
    "catalogue",
    builtIn.map((p) => ({ ...p, published: true })),
    async () => {
      const db = await getDb();
      const [listings, rows] = await Promise.all([
        db.listing.findMany({ select: { slug: true, published: true, photos: true, price: true, oldPrice: true } }),
        db.product.findMany({ orderBy: { createdAt: "desc" } }),
      ]);
      const by = new Map(listings.map((l) => [l.slug, l]));
      const saved = new Map(rows.map((r) => [r.slug, r]));
      const urls = (slug: string) => (by.get(slug)?.photos ?? []).map(photoUrl);
      const published = (slug: string) => by.get(slug)?.published ?? true;
      // A built-in product edited in the console is read from its row, keeping its own photo until one is uploaded.
      const withListingPrice = (p: Product): Product => ({ ...p, price: by.get(p.slug)?.price ?? p.price, old: by.get(p.slug)?.oldPrice ?? p.old });
      const built = builtIn.map((p): CatalogueEntry => {
        const r = saved.get(p.slug);
        const u = urls(p.slug);
        const base = r ? { ...fromRow(r, u), custom: false } : p;
        return { ...withListingPrice(base), image: u[0] ?? p.image, photos: u.length ? u : undefined, published: published(p.slug) };
      });
      const added = rows.filter((r) => !builtInSlugs.has(r.slug)).map((r) => ({ ...withListingPrice(fromRow(r, urls(r.slug))), published: published(r.slug) }));
      // Newest first: what staff just added leads the shop.
      return [...added, ...built];
    },
  );
});

/** What customers can see: products on sale. */
export const shopProducts = async (): Promise<Product[]> => (await getCatalogue()).filter((p) => p.published).map(strip);

/** One product by slug, on sale or not. */
export async function findProduct(slug: string): Promise<CatalogueEntry | undefined> {
  return (await getCatalogue()).find((p) => p.slug === slug);
}

const builtInSlugs = new Set(builtIn.map((p) => p.slug));
/** A catalogue entry as the shop's Product. */
export function strip(e: CatalogueEntry): Product {
  const p: Product & { published?: boolean } = { ...e };
  delete p.published;
  return p;
}
