import type { MetadataRoute } from "next";
import { products } from "@/lib/data";

const BASE = "https://voltt.store";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    { url: BASE, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${BASE}/repairs`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE}/cart`, lastModified: now, changeFrequency: "weekly", priority: 0.4 },
  ];

  const productPages: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${BASE}/product/${p.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.9,
  }));

  return [...staticPages, ...productPages];
}
