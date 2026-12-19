"use client";

import Image from "next/image";

type Props = {
  image: string;
  name: string;
  rotateY?: number;
  scale?: number;
  opacity?: number;
};

export function AnatomyFallback({ image, name, rotateY = 0, scale = 1, opacity = 1 }: Props) {
  return (
    <div
      className="relative h-[320px] w-[320px] sm:h-[380px] sm:w-[380px] md:h-[440px] md:w-[440px] transition-all duration-700"
      style={{
        perspective: "1200px",
        opacity,
      }}
    >
      <div
        className="relative h-full w-full"
        style={{
          transform: `scale(${scale}) rotateY(${rotateY}deg)`,
          transformStyle: "preserve-3d",
        }}
      >
        <Image
          src={image}
          alt={name}
          fill
          sizes="(max-width: 768px) 320px, 440px"
          className="object-contain drop-shadow-[0_20px_60px_rgba(0,0,0,0.5)]"
        />
      </div>
    </div>
  );
}
