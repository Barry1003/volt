"use client";

import { PhoneModel } from "../models/PhoneModel";
import { SamsungPhoneModel } from "../models/SamsungPhoneModel";
import { LaptopModel } from "../models/LaptopModel";
import { DramaticLighting } from "../effects/Lighting";
import { Ground } from "../effects/Ground";
import { getDeviceConfig } from "../models/device-data";

type Props = {
  slug: string;
  showGround?: boolean;
  autoRotate?: boolean;
};

export function HeroScene({ slug, showGround = true, autoRotate = true }: Props) {
  const config = getDeviceConfig(slug);
  if (!config) return null;

  const phoneProps = { components: config.components, bodyColor: config.bodyColor, autoRotate: false };
  const pairedPhone = slug === "iphone-15-pro-max" || slug === "galaxy-s24-ultra";

  return (
    <>
      <DramaticLighting />
      <Ground visible={showGround} />
      <group key={slug}>
        {config.kind === "phone" && pairedPhone ? (
          <>
            <group position={[-1.38, 0, -0.35]} rotation={[0, Math.PI - 0.12, 0]}>
              {slug === "galaxy-s24-ultra" ? <SamsungPhoneModel {...phoneProps} /> : <PhoneModel slug={slug} {...phoneProps} />}
            </group>
            <group position={[1.35, 0, 0.35]} rotation={[0, -0.12, 0]}>
              {slug === "galaxy-s24-ultra" ? <SamsungPhoneModel {...phoneProps} /> : <PhoneModel slug={slug} {...phoneProps} />}
            </group>
          </>
        ) : config.kind === "phone" ? (
          <PhoneModel
            slug={slug}
            components={config.components}
            bodyColor={config.bodyColor}
            autoRotate={autoRotate}
            autoRotateSpeed={0.3}
          />
        ) : (
          <LaptopModel
            components={config.components}
            bodyColor={config.bodyColor}
            autoRotate={autoRotate}
            autoRotateSpeed={0.2}
          />
        )}
      </group>
    </>
  );
}
