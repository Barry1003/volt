"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import { MAX_PHOTO_BYTES, PHOTO_MAX_SIDE } from "@/lib/photo-rules";

/**
 * Shrinks a photo in the browser before it goes up: longest side 1600px, WebP where the browser can write it.
 * Re-drawing also drops the camera's EXIF data (location included).
 */
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, PHOTO_MAX_SIDE / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * k);
  canvas.height = Math.round(bmp.height * k);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const encode = (type: string, q?: number) => new Promise<Blob | null>((ok) => canvas.toBlob(ok, type, q));
  const webp = await encode("image/webp", 0.86);
  // Browsers that can't write WebP hand back a PNG; if that is too big, fall back to JPEG.
  if (webp && (webp.type === "image/webp" || webp.size <= MAX_PHOTO_BYTES)) return webp;
  return (await encode("image/jpeg", 0.86)) ?? file;
}

/** The product's photo in the console. Tap it to upload a new one; "Original" goes back to the built-in photo. */
export function PhotoEdit({
  slug,
  name,
  src,
  custom,
  size = 44,
  children,
}: {
  slug: string;
  name: string;
  src: string;
  custom: boolean;
  size?: number;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  // The local preview shows only until the page brings back a new src (the uploaded photo).
  const [local, setPreview] = useState<{ url: string; over: string } | null>(null);
  const preview = local && local.over === src ? local.url : null;
  const [error, setError] = useState("");
  const [refreshing, startRefresh] = useTransition();

  const send = async (init: RequestInit, url = "/api/console/photo") => {
    setError("");
    setBusy(true);
    try {
      const res = await fetch(url, init);
      const r = (await res.json().catch(() => ({ ok: false, error: "The upload didn't go through. Try again." }))) as { ok: boolean; error?: string };
      if (!r.ok) throw new Error(r.error);
      startRefresh(() => router.refresh());
      return true;
    } catch (e) {
      setError((e as Error).message || "The upload didn't go through. Try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const upload = async (file: File) => {
    setPreview({ url: URL.createObjectURL(file), over: src });
    let blob: Blob;
    try {
      blob = await shrink(file);
    } catch {
      setPreview(null);
      return setError("That file isn't a photo this browser can read.");
    }
    const form = new FormData();
    form.set("slug", slug);
    form.set("photo", blob, `${slug}.${blob.type.split("/")[1] ?? "jpg"}`);
    if (!(await send({ method: "POST", body: form }))) setPreview(null);
  };

  const working = busy || refreshing;
  return (
    <div className="flex min-w-0 items-center gap-3">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={working}
        aria-label={`Change the photo of ${name}`}
        title="Change photo"
        style={{ width: size, height: size }}
        className="group relative shrink-0 overflow-hidden rounded-[8px] bg-plate disabled:cursor-wait"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- a local blob: preview while it uploads */}
        {preview ? <img src={preview} alt="" className="h-full w-full object-contain p-1" /> : <Image src={src} alt="" fill sizes={`${size}px`} className="object-contain p-1" />}
        <span
          className={`absolute inset-0 flex items-center justify-center bg-ink/55 text-white transition-opacity duration-150 ${working ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"}`}
        >
          {working ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <Icon name="camera" size={18} />}
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void upload(f);
        }}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        {children}
        {custom && (
          <span className="text-xs text-muted">
            Uploaded photo ·{" "}
            <button
              type="button"
              disabled={working}
              onClick={() => {
                setPreview(null);
                void send({ method: "DELETE" }, `/api/console/photo?slug=${encodeURIComponent(slug)}`);
              }}
              className="font-semibold underline decoration-line underline-offset-4 hover:text-ink disabled:opacity-60"
            >
              use the original
            </button>
          </span>
        )}
        {error && (
          <span role="alert" className="text-xs font-medium text-danger">
            {error}
          </span>
        )}
      </div>
    </div>
  );
}
