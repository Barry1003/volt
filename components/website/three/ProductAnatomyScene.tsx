"use client";

import { useRef, useMemo, useCallback } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
// No external asset imports — all lighting is local to avoid CSP issues
import * as THREE from "three";
import {
  PhoneModel,
  LaptopModel,
  PHONE_COMPONENTS,
  LAPTOP_COMPONENTS,
  type ComponentConfig,
} from "./DeviceModels";

type DeviceData = {
  slug: string;
  name: string;
  kind: "phone" | "laptop";
  brand: string;
  specs: string;
  price: number;
  image: string;
};

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}
function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}
function smoothstep(edge0: number, edge1: number, x: number) {
  if (edge1 === edge0) return x >= edge1 ? 1 : 0;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function SceneContent({
  devices,
  scrollProgress,
}: {
  devices: DeviceData[];
  scrollProgress: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const { camera } = useThree();

  const deviceCount = devices.length;
  const phasesPerDevice = 5;
  const totalPhases = deviceCount * phasesPerDevice + 1;

  const getDeviceState = useCallback(
    (progress: number) => {
      const phase = progress * totalPhases;
      const deviceIndex = Math.min(
        Math.floor(phase / phasesPerDevice),
        deviceCount - 1,
      );
      const localPhase = (phase % phasesPerDevice) / phasesPerDevice;

      return {
        deviceIndex,
        introProgress: smoothstep(0, 0.15, localPhase),
        isolateProgress: smoothstep(0.15, 0.3, localPhase),
        explodeProgress: smoothstep(0.3, 0.6, localPhase),
        labelProgress: smoothstep(0.45, 0.65, localPhase),
        reassembleProgress: smoothstep(0.7, 0.9, localPhase),
        exitProgress: smoothstep(0.85, 1.0, localPhase),
        rawPhase: localPhase,
      };
    },
    [totalPhases, deviceCount],
  );

  const state = useMemo(
    () => getDeviceState(scrollProgress),
    [scrollProgress, getDeviceState],
  );

  useFrame(() => {
    const camY = lerp(2, 0.5, scrollProgress);
    const camZ = lerp(12, 8, Math.min(scrollProgress * 2, 1));
    camera.position.set(0, camY, camZ);
    camera.lookAt(0, 0, 0);
  });

  const devicePositions = useMemo(() => {
    const positions: [number, number, number][] = [];
    const spread = 3.5;
    for (let i = 0; i < deviceCount; i++) {
      const angle = (i / deviceCount) * Math.PI * 2 - Math.PI / 2;
      positions.push([
        Math.cos(angle) * spread,
        0,
        Math.sin(angle) * spread * 0.5,
      ]);
    }
    return positions;
  }, [deviceCount]);

  return (
    <group ref={groupRef}>
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 8, 5]} intensity={1.5} />
      <directionalLight position={[-3, 4, -2]} intensity={0.6} color="#c8f542" />
      <pointLight position={[0, 6, 4]} intensity={0.8} color="#ffffff" />
      <hemisphereLight args={["#ffffff", "#1a1a2e", 0.4]} />

      {devices.map((device, i) => {
        const isActive = i === state.deviceIndex;
        const basePos = devicePositions[i] || [0, 0, 0];

        let posX = basePos[0];
        let posY = basePos[1];
        let posZ = basePos[2];
        let scale = 0.8;
        let rotY = 0;
        let explode = 0;
        let showLabels = false;

        if (isActive) {
          posX = lerp(basePos[0], 0, state.isolateProgress);
          posY = lerp(basePos[1], 0, state.isolateProgress);
          posZ = lerp(basePos[2], 0, state.isolateProgress);
          scale = lerp(0.8, 1.3, state.isolateProgress);
          rotY = lerp(0, -0.4, state.isolateProgress);

          explode = state.explodeProgress * (1 - state.reassembleProgress);
          showLabels = state.labelProgress > 0.1 && state.reassembleProgress < 0.5;

          if (state.exitProgress > 0) {
            posX = lerp(0, -8, state.exitProgress);
            scale = lerp(1.3, 0.5, state.exitProgress);
          }
        } else {
          const fadeAway = isActive ? 0 : state.isolateProgress;
          const awayDir = basePos[0] > 0 ? 1 : -1;
          posX = basePos[0] + awayDir * fadeAway * 4;
          scale = lerp(0.8, 0.3, fadeAway);
        }

        const isPhone = device.kind === "phone";
        const DeviceModel = isPhone ? PhoneModel : LaptopModel;

        return (
          <group
            key={device.slug}
            position={[posX, posY, posZ]}
            visible={scale > 0.05}
          >
            <DeviceModel
              explodeProgress={explode}
              rotation={[isPhone ? 0 : -0.3, rotY, 0]}
              scale={scale}
              showLabels={showLabels}
            />
          </group>
        );
      })}

      <mesh position={[0, -2.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[20, 20]} />
        <meshBasicMaterial color="#050607" transparent opacity={0.8} />
      </mesh>
    </group>
  );
}

export function ProductAnatomyCanvas({
  devices,
  scrollProgress,
}: {
  devices: DeviceData[];
  scrollProgress: number;
}) {
  return (
    <Canvas
      camera={{ position: [0, 2, 12], fov: 45 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      dpr={[1, 1.5]}
      style={{ background: "transparent" }}
    >
      <SceneContent devices={devices} scrollProgress={scrollProgress} />
    </Canvas>
  );
}

export function getDeviceComponents(kind: "phone" | "laptop"): ComponentConfig[] {
  return kind === "phone" ? PHONE_COMPONENTS : LAPTOP_COMPONENTS;
}

export type { DeviceData };
