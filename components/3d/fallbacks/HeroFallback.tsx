"use client";

import Image from "next/image";

type Props = {
  image: string;
  name: string;
  priority?: boolean;
};

export function HeroFallback({ image, name, priority = false }: Props) {
  return (
    <div className="relative h-full w-full">
      <Image
        src={image}
        alt={name}
        fill
        loading={priority ? "eager" : "lazy"}
        sizes="560px"
        className="object-contain drop-shadow-[0_24px_30px_rgba(0,0,0,0.14)]"
      />
    </div>
  );
}
