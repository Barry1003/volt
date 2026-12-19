"use client";

import { DeviceCanvas } from "./canvas/DeviceCanvas";
import { HeroScene } from "./scenes/HeroScene";
import { HeroFallback } from "./fallbacks/HeroFallback";
import { useDevicePerformance } from "./hooks/useDevicePerformance";
import { getDeviceConfig } from "./models/device-data";

type Props = {
  slug: string;
  image: string;
  name: string;
  priority?: boolean;
  className?: string;
  tablet?: boolean;
};

export function HeroDeviceView({ slug, image, name, priority = false, className, tablet = false }: Props) {
  const tier = useDevicePerformance();
  const config = getDeviceConfig(slug);

  if (tier === "fallback" || !config) {
    return <HeroFallback image={image} name={name} priority={priority} />;
  }

  return (
    <div className={className ?? "h-full w-full"}>
      <DeviceCanvas
        className="!h-full !w-full"
        fallback={<HeroFallback image={image} name={name} priority={priority} />}
        camera={config.kind === "phone"
          ? { position: [0, 0.2, tablet ? 8 : 9.5], fov: 40 }
          : { position: [0, 0.9, tablet ? 9.8 : 11.5], fov: 42 }}
      >
        <HeroScene slug={slug} showGround autoRotate={false} />
      </DeviceCanvas>
    </div>
  );
}
