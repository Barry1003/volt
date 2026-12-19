"use client";

import Image from "next/image";

/** Uses the supplied product photograph intact, with a grounded studio shadow. */
export function PhotoStudioView({ image, name, priority = false }: { image: string; name: string; priority?: boolean }) {
  return (
    <div className="relative h-full w-full [perspective:1200px]">
      <div aria-hidden="true" className="absolute bottom-[3%] left-[18%] h-[9%] w-[64%] rounded-full bg-black/20 blur-xl" />
      <div className="relative h-full w-full [transform:rotateY(-2deg)_rotateX(1deg)]">
        <Image src={image} alt={name} fill loading={priority ? "eager" : "lazy"} sizes="(min-width: 1280px) 560px, (min-width: 768px) 70vw, 90vw" className="object-contain drop-shadow-[0_18px_20px_rgba(0,0,0,0.18)]" />
      </div>
    </div>
  );
}
