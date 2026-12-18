"use client";

import Image from "next/image";
import { useState } from "react";

/** A large photo with a "Primary" tag on the cover, and a strip of thumbnails that switch it. */
export function PhotoPicker({ photos, name }: { photos: string[]; name: string }) {
  const [i, setI] = useState(0);
  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-white">
        <Image src={photos[i]} alt={`${name}, photo ${i + 1} of ${photos.length}`} fill sizes="(min-width: 1024px) 420px, 100vw" className="object-contain p-6" priority />
        {i === 0 && <span className="absolute left-3 top-3 rounded-md bg-black/80 px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-white">Primary</span>}
      </div>
      {photos.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {photos.map((src, k) => (
            <button
              key={src + k}
              type="button"
              onClick={() => setI(k)}
              aria-label={`Show photo ${k + 1}`}
              aria-pressed={k === i}
              className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-white ring-2 transition-shadow ${k === i ? "ring-(--console-chart-1)" : "ring-transparent hover:ring-line"}`}
            >
              <Image src={src} alt="" fill sizes="80px" className="object-contain p-1.5" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
