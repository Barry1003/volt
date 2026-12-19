import { describe, expect, it } from "vitest";
import { products } from "@/lib/data";
import { DEFAULT_HERO, checkHeroSelections, suggestedHero } from "@/lib/hero-config";

describe("homepage hero settings", () => {
  it("accepts the built-in phone and laptop slides", () => {
    expect(checkHeroSelections(DEFAULT_HERO, products).selections).toEqual(DEFAULT_HERO);
  });

  it("accepts an uploaded image only for its selected product", () => {
    const slide = { ...DEFAULT_HERO[2], image: "/api/photos/products/hero-galaxy-s24-ultra/abcdefgh1234.webp" };
    expect(checkHeroSelections([slide], products).selections).toEqual([slide]);
    expect(checkHeroSelections([{ ...slide, slug: "iphone-15-pro-max" }], products).errors["slide0.image"]).toBeTruthy();
    expect(checkHeroSelections([{ ...slide, presentation: "model" }], products).errors["slide0.presentation"]).toBeTruthy();
  });

  it("rejects duplicate products and pins outside the image", () => {
    const offImage = { ...DEFAULT_HERO[0], features: [{ ...DEFAULT_HERO[0].features[0], point: { x: 2, y: .5 } }] };
    const result = checkHeroSelections([offImage, DEFAULT_HERO[0]], products);
    expect(result.selections).toBeUndefined();
    expect(result.errors["slide0.point0"]).toBeTruthy();
    expect(result.errors["slide1.slug"]).toBeTruthy();
  });

  it("prefills another catalogue brand from its own spec sheet", () => {
    const product = products.find((p) => p.slug === "dell-xps-13-plus")!;
    const slide = suggestedHero(product);
    expect(slide.slug).toBe(product.slug);
    expect(slide.image).toBe(product.image);
    expect(slide.presentation).toBe("studio");
    expect(slide.features.map((f) => f.label)).toContain("Display");
  });
});
