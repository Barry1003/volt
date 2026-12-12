import { describe, expect, it } from "vitest";
import { isPhotoKey, photoKey, photoUrl, sniffPhotoType } from "@/lib/photo-rules";

describe("photo keys", () => {
  it("makes a fresh key per upload under the product", () => {
    const key = photoKey("iphone-15-pro-max", "image/webp", "abc123xyz9");
    expect(key).toBe("products/iphone-15-pro-max/abc123xyz9.webp");
    expect(isPhotoKey(key)).toBe(true);
    expect(photoUrl(key)).toBe("/api/photos/products/iphone-15-pro-max/abc123xyz9.webp");
  });
  it("refuses paths outside product photos", () => {
    for (const k of ["../secret", "products/x/../../a.webp", "products/x/abc123xyz9.svg", "other/x/abc123xyz9.webp", "products/X/abc123xyz9.webp"])
      expect(isPhotoKey(k)).toBe(false);
  });
});

describe("sniffPhotoType", () => {
  const bytes = (...xs: (number | string)[]) => new Uint8Array(xs.flatMap((x) => (typeof x === "string" ? [...x].map((c) => c.charCodeAt(0)) : [x])));
  it("reads the real type from the first bytes", () => {
    expect(sniffPhotoType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(sniffPhotoType(bytes(0x89, "PNG", 0x0d, 0x0a))).toBe("image/png");
    expect(sniffPhotoType(bytes("RIFF", 0, 0, 0, 0, "WEBPVP8 "))).toBe("image/webp");
    expect(sniffPhotoType(bytes(0, 0, 0, 0x20, "ftypavif"))).toBe("image/avif");
  });
  it("turns away anything else", () => {
    expect(sniffPhotoType(bytes("<svg xmlns="))).toBe(null);
    expect(sniffPhotoType(bytes("%PDF-1.7"))).toBe(null);
  });
});
