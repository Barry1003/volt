import "server-only";
import { accountsEnabled, getDb } from "@/db";
import { safeRead } from "./stock";
import { PHOTO_TYPES, photoKey, photoUrl } from "./photo-rules";

/**
 * Product photos uploaded in the console.
 * - Neon object storage (S3-compatible) when the NEON_STORAGE_* variables are set. Objects are read back through
 *   /api/photos/<key>, so the bucket can stay private and Vercel's CDN caches each photo (keys never change).
 * - Not set, outside Vercel (local dev, CI): kept in memory, like the PGlite database. Gone when the server stops.
 * - Not set on Vercel: uploads are off and the console says which variables to add.
 * Vercel reserves AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY / AWS_REGION, so Neon's values go in under these names.
 */
const env = {
  endpoint: process.env.NEON_STORAGE_ENDPOINT,
  region: process.env.NEON_STORAGE_REGION,
  keyId: process.env.NEON_STORAGE_KEY_ID,
  secret: process.env.NEON_STORAGE_SECRET,
  bucket: process.env.NEON_STORAGE_BUCKET || "product-photos",
};
const neonReady = !!(env.endpoint && env.region && env.keyId && env.secret);
export const STORAGE_VARS = ["NEON_STORAGE_ENDPOINT", "NEON_STORAGE_REGION", "NEON_STORAGE_KEY_ID", "NEON_STORAGE_SECRET"] as const;

export type PhotoStore = "neon" | "memory" | "off";
export const photoStore: PhotoStore = !accountsEnabled ? "off" : neonReady ? "neon" : process.env.VERCEL ? "off" : "memory";

type Obj = { body: Uint8Array; type: string };
const shared = globalThis as typeof globalThis & { __voltPhotos?: Map<string, Obj>; __voltS3?: Promise<import("@aws-sdk/client-s3").S3Client> };

function s3() {
  shared.__voltS3 ??= import("@aws-sdk/client-s3").then(
    ({ S3Client }) =>
      new S3Client({
        endpoint: env.endpoint,
        region: env.region,
        credentials: { accessKeyId: env.keyId!, secretAccessKey: env.secret! },
        forcePathStyle: true, // Neon only does path-style addressing
        requestChecksumCalculation: "WHEN_REQUIRED",
        responseChecksumValidation: "WHEN_REQUIRED",
      }),
  );
  return shared.__voltS3;
}
const memory = () => (shared.__voltPhotos ??= new Map());

export async function putPhoto(key: string, body: Uint8Array, type: string) {
  if (photoStore === "memory") return void memory().set(key, { body, type });
  if (photoStore !== "neon") throw new Error("Photo storage is off.");
  const { PutObjectCommand } = await import("@aws-sdk/client-s3");
  await (await s3()).send(
    new PutObjectCommand({ Bucket: env.bucket, Key: key, Body: body, ContentType: type, CacheControl: "public, max-age=31536000, immutable" }),
  );
}

export async function getPhoto(key: string): Promise<Obj | null> {
  if (photoStore === "memory") return memory().get(key) ?? null;
  if (photoStore !== "neon") return null;
  const { GetObjectCommand, NoSuchKey } = await import("@aws-sdk/client-s3");
  try {
    const res = await (await s3()).send(new GetObjectCommand({ Bucket: env.bucket, Key: key }));
    if (!res.Body) return null;
    return { body: await res.Body.transformToByteArray(), type: res.ContentType ?? "application/octet-stream" };
  } catch (e) {
    if (e instanceof NoSuchKey || (e as { name?: string }).name === "NoSuchKey") return null;
    throw e;
  }
}

/** Best effort: a photo left behind costs a little storage, never a broken page. */
export async function deletePhoto(key: string) {
  try {
    if (photoStore === "memory") return void memory().delete(key);
    if (photoStore !== "neon") return;
    const { DeleteObjectCommand } = await import("@aws-sdk/client-s3");
    await (await s3()).send(new DeleteObjectCommand({ Bucket: env.bucket, Key: key }));
  } catch (e) {
    console.error("[photos] couldn't delete", key, e);
  }
}

/** Uploaded photos by product slug, as URLs the shop can show. Empty when accounts are off or the read fails. */
export async function photoOverrides(): Promise<Record<string, string>> {
  if (!accountsEnabled) return {};
  return safeRead("photoOverrides", {}, async () => {
    const rows = await (await getDb()).listing.findMany({ where: { photo: { not: null } }, select: { slug: true, photo: true } });
    return Object.fromEntries(rows.map((r) => [r.slug, photoUrl(r.photo!)]));
  });
}

export { PHOTO_TYPES, photoKey, photoUrl };
