"use client";

import { useRef, useMemo, useCallback } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { PhoneModel } from "../models/PhoneModel";
import { SamsungPhoneModel } from "../models/SamsungPhoneModel";
import { LaptopModel } from "../models/LaptopModel";
import { DramaticLighting } from "../effects/Lighting";
import { Ground } from "../effects/Ground";
import { getDeviceConfig, type DeviceConfig } from "../models/device-data";

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number) {
  if (edge1 === edge0) return x >= edge1 ? 1 : 0;
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

type Props = {
  slugs: string[];
  scrollProgress: number;
  showLabels?: boolean;
};

function ComponentLabel({ label, spec, opacity }: { label: string; spec: string; opacity: number }) {
  if (opacity < 0.05) return null;
  return (
    <Html center distanceFactor={10} style={{ opacity, pointerEvents: "none", transition: "opacity 0.3s" }}>
      <div className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-white/10 bg-black/80 px-3 py-1.5 backdrop-blur-sm">
        <span className="h-1.5 w-1.5 rounded-full bg-[#c8f542]" />
        <span className="text-[11px] font-bold text-white">{label}</span>
        <span className="text-[10px] text-white/50">{spec}</span>
      </div>
    </Html>
  );
}

function AnimatedDevice({
  config,
  enterProgress,
  explodeProgress,
  labelProgress,
  exitProgress,
}: {
  config: DeviceConfig;
  enterProgress: number;
  explodeProgress: number;
  labelProgress: number;
  exitProgress: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const opacity = enterProgress * (1 - exitProgress);
  const scale = 1 + enterProgress * 0.1 - exitProgress * 0.3;

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.scale.setScalar(scale);
      groupRef.current.visible = opacity > 0.01;
    }
  });

  return (
    <group ref={groupRef}>
      {config.slug === "galaxy-s24-ultra" ? (
        <SamsungPhoneModel
          components={config.components}
          bodyColor={config.bodyColor}
          explodeProgress={explodeProgress}
          autoRotate={false}
        />
      ) : config.kind === "phone" ? (
        <PhoneModel
          slug={config.slug}
          components={config.components}
          bodyColor={config.bodyColor}
          explodeProgress={explodeProgress}
          autoRotate={false}
        />
      ) : (
        <LaptopModel
          components={config.components}
          bodyColor={config.bodyColor}
          explodeProgress={explodeProgress}
          autoRotate={false}
        />
      )}
      {/* Labels on exploded components */}
      {explodeProgress > 0.3 && config.components.map((c, i) => {
        const lerpT = explodeProgress;
        const labelOffset = c.name === "display" || c.name === "display-panel"
          ? [0, c.size[1] / 2 + 0.25]
          : c.name === "rear-enclosure"
            ? [-c.size[0] / 2 - 1, -c.size[1] / 2 + 0.3]
          : c.name === "chassis"
            ? [0, -c.size[1] / 2 - 1.1]
            : [c.explodedOffset[0] >= 0 ? c.size[0] / 2 + 0.2 : -c.size[0] / 2 - 0.2, 0];
        const pos: [number, number, number] = [
          c.offset[0] + (c.explodedOffset[0] - c.offset[0]) * lerpT + labelOffset[0],
          c.offset[1] + (c.explodedOffset[1] - c.offset[1]) * lerpT + labelOffset[1],
          c.offset[2] + (c.explodedOffset[2] - c.offset[2]) * lerpT,
        ];
        const delay = i * 0.15;
        const itemOpacity = Math.max(0, Math.min(1, (labelProgress - delay) / (1 - delay)));
        return (
          <group key={c.name} position={pos}>
            <ComponentLabel label={c.label} spec={c.spec} opacity={itemOpacity * opacity} />
          </group>
        );
      })}
    </group>
  );
}

function CameraController({ scrollProgress, deviceCount }: { scrollProgress: number; deviceCount: number }) {
  const { camera } = useThree();

  useFrame(() => {
    const phase = scrollProgress * deviceCount;
    const deviceIndex = Math.min(Math.floor(phase), deviceCount - 1);
    const localPhase = phase - deviceIndex;
    const explodePeak = smoothstep(0.3, 0.5, localPhase) * (1 - smoothstep(0.7, 0.9, localPhase));
    const camY = lerp(1.5, 0.5, explodePeak);
    const camZ = lerp(10, 13, explodePeak);
    camera.position.set(0, camY, camZ);
    camera.lookAt(0, 0, 0);
  });

  return null;
}

export function AnatomyScene({ slugs, scrollProgress, showLabels = true }: Props) {
  const configs = useMemo(
    () => slugs.map(getDeviceConfig).filter((c): c is DeviceConfig => !!c),
    [slugs],
  );

  const deviceCount = configs.length;

  const getDeviceState = useCallback(
    (progress: number) => {
      const phase = progress * deviceCount;
      const deviceIndex = Math.min(Math.floor(phase), deviceCount - 1);
      const localPhase = phase - deviceIndex;
      return {
        deviceIndex,
        enterProgress: smoothstep(0, 0.15, localPhase),
        explodeProgress: smoothstep(0.2, 0.55, localPhase) * (1 - smoothstep(0.7, 0.85, localPhase)),
        labelProgress: smoothstep(0.35, 0.6, localPhase) * (1 - smoothstep(0.65, 0.85, localPhase)),
        exitProgress: smoothstep(0.85, 1.0, localPhase),
      };
    },
    [deviceCount],
  );

  const state = useMemo(() => getDeviceState(scrollProgress), [scrollProgress, getDeviceState]);

  if (!configs.length) return null;

  const activeConfig = configs[state.deviceIndex];

  return (
    <>
      <DramaticLighting intensity={0.9} />
      <Ground visible={state.explodeProgress < 0.3} />
      <CameraController scrollProgress={scrollProgress} deviceCount={deviceCount} />
      <AnimatedDevice
        config={activeConfig}
        enterProgress={state.enterProgress}
        explodeProgress={state.explodeProgress}
        labelProgress={showLabels ? state.labelProgress : 0}
        exitProgress={state.exitProgress}
      />
    </>
  );
}
