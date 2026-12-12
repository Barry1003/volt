import { STORAGE_VARS } from "@/lib/photos";

/** Shown on product pages while photo storage has no keys. */
export function StorageOff() {
  return (
    <p role="status" className="card mx-4 mt-4 max-w-[720px] px-4 py-3 text-[13px] text-muted lg:mx-8">
      <span className="font-bold text-ink">Photo uploads are off.</span> Add {STORAGE_VARS.join(", ")} (and optionally NEON_STORAGE_BUCKET) in Vercel, then redeploy.
    </p>
  );
}
