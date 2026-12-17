"use client";

import { useRef, useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RoundedBox, Text } from "@react-three/drei";

const VOLT_LIME = "#c8f542";
const DARK_METAL = "#1a1a1c";
const GLASS = "#2a3040";
const SILVER = "#c8c8cc";
const BATTERY_GREEN = "#2d5a1e";
const PCB_GREEN = "#1a3d14";
const COPPER = "#b87333";

type ComponentConfig = {
  name: string;
  geometry: "box" | "cylinder" | "rounded";
  size: [number, number, number];
  offset: [number, number, number];
  explodedOffset: [number, number, number];
  color: string;
  metalness?: number;
  roughness?: number;
  opacity?: number;
  transparent?: boolean;
  label: string;
  spec: string;
};

const PHONE_COMPONENTS: ComponentConfig[] = [
  {
    name: "rear-enclosure",
    geometry: "rounded",
    size: [2.4, 5.0, 0.15],
    offset: [0, 0, -0.2],
    explodedOffset: [0, 0, -2.5],
    color: "#2B2C2E",
    metalness: 0.9,
    roughness: 0.15,
    label: "Titanium Enclosure",
    spec: "Grade 5 titanium — lightweight, premium construction",
  },
  {
    name: "battery",
    geometry: "rounded",
    size: [2.0, 3.2, 0.12],
    offset: [0, -0.3, -0.05],
    explodedOffset: [3.0, -0.5, -1.2],
    color: BATTERY_GREEN,
    metalness: 0.1,
    roughness: 0.8,
    label: "Battery",
    spec: "4,422 mAh — all-day battery life with optimised power management",
  },
  {
    name: "logic-board",
    geometry: "rounded",
    size: [1.8, 2.0, 0.06],
    offset: [0, 1.0, -0.05],
    explodedOffset: [-3.2, 1.2, -0.8],
    color: PCB_GREEN,
    metalness: 0.3,
    roughness: 0.5,
    label: "A17 Pro Chip",
    spec: "3nm process — peak performance for demanding apps and gaming",
  },
  {
    name: "camera-module",
    geometry: "rounded",
    size: [1.2, 1.2, 0.3],
    offset: [-0.4, 1.8, -0.35],
    explodedOffset: [-2.8, 3.0, -2.0],
    color: DARK_METAL,
    metalness: 0.85,
    roughness: 0.1,
    label: "48MP Camera System",
    spec: "Triple-lens with 5x optical zoom — professional-grade photography",
  },
  {
    name: "display",
    geometry: "rounded",
    size: [2.4, 5.0, 0.08],
    offset: [0, 0, 0.12],
    explodedOffset: [0, 0, 2.5],
    color: GLASS,
    metalness: 0.1,
    roughness: 0.05,
    opacity: 0.85,
    transparent: true,
    label: '6.7" Super Retina XDR',
    spec: "ProMotion 120Hz OLED — immersive, always-on display",
  },
];

const LAPTOP_COMPONENTS: ComponentConfig[] = [
  {
    name: "chassis",
    geometry: "rounded",
    size: [5.6, 0.2, 3.6],
    offset: [0, -0.6, 0],
    explodedOffset: [0, -3.0, 0],
    color: SILVER,
    metalness: 0.85,
    roughness: 0.15,
    label: "Aluminium Chassis",
    spec: "100% recycled aluminium — premium unibody construction",
  },
  {
    name: "battery",
    geometry: "rounded",
    size: [4.8, 0.12, 2.8],
    offset: [0, -0.35, 0.1],
    explodedOffset: [3.5, -1.8, 0.5],
    color: BATTERY_GREEN,
    metalness: 0.1,
    roughness: 0.8,
    label: "Battery",
    spec: "Up to 18 hours — all-day productivity on a single charge",
  },
  {
    name: "motherboard",
    geometry: "rounded",
    size: [4.2, 0.04, 2.4],
    offset: [0, -0.15, 0],
    explodedOffset: [-3.8, -0.8, -0.5],
    color: PCB_GREEN,
    metalness: 0.3,
    roughness: 0.5,
    label: "Apple M2 Chip",
    spec: "8-core CPU, 10-core GPU — breakthrough performance and efficiency",
  },
  {
    name: "keyboard",
    geometry: "rounded",
    size: [5.0, 0.08, 2.0],
    offset: [0, 0.05, 0.4],
    explodedOffset: [0, 1.5, 2.0],
    color: DARK_METAL,
    metalness: 0.6,
    roughness: 0.3,
    label: "Magic Keyboard",
    spec: "Backlit with Touch ID — precise typing with biometric security",
  },
  {
    name: "display",
    geometry: "rounded",
    size: [5.4, 0.08, 3.4],
    offset: [0, 2.4, -1.6],
    explodedOffset: [0, 4.5, -3.5],
    color: GLASS,
    metalness: 0.1,
    roughness: 0.05,
    opacity: 0.85,
    transparent: true,
    label: '13.6" Liquid Retina',
    spec: "500 nits brightness, P3 wide colour — stunning visual clarity",
  },
];

type DeviceType = "phone" | "laptop";

function DeviceComponent({
  config,
  explodeProgress,
  showLabel,
}: {
  config: ComponentConfig;
  explodeProgress: number;
  showLabel: boolean;
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  const position = useMemo(() => {
    const p = explodeProgress;
    return [
      config.offset[0] + (config.explodedOffset[0] - config.offset[0]) * p,
      config.offset[1] + (config.explodedOffset[1] - config.offset[1]) * p,
      config.offset[2] + (config.explodedOffset[2] - config.offset[2]) * p,
    ] as [number, number, number];
  }, [config, explodeProgress]);

  const material = useMemo(
    () => ({
      color: config.color,
      metalness: config.metalness ?? 0.5,
      roughness: config.roughness ?? 0.3,
      transparent: config.transparent ?? false,
      opacity: config.opacity ?? 1,
    }),
    [config],
  );

  return (
    <group>
      <RoundedBox
        ref={meshRef}
        args={config.size}
        radius={0.08}
        smoothness={4}
        position={position}
      >
        <meshStandardMaterial {...material} />
      </RoundedBox>
    </group>
  );
}

export function PhoneModel({
  explodeProgress = 0,
  rotation = [0, 0, 0] as [number, number, number],
  scale = 1,
  showLabels = false,
}: {
  explodeProgress?: number;
  rotation?: [number, number, number];
  scale?: number;
  showLabels?: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);

  return (
    <group ref={groupRef} rotation={rotation} scale={scale}>
      {PHONE_COMPONENTS.map((comp) => (
        <DeviceComponent
          key={comp.name}
          config={comp}
          explodeProgress={explodeProgress}
          showLabel={showLabels && explodeProgress > 0.3}
        />
      ))}
    </group>
  );
}

export function LaptopModel({
  explodeProgress = 0,
  rotation = [0, 0, 0] as [number, number, number],
  scale = 1,
  showLabels = false,
}: {
  explodeProgress?: number;
  rotation?: [number, number, number];
  scale?: number;
  showLabels?: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);

  return (
    <group ref={groupRef} rotation={rotation} scale={scale}>
      {LAPTOP_COMPONENTS.map((comp) => (
        <DeviceComponent
          key={comp.name}
          config={comp}
          explodeProgress={explodeProgress}
          showLabel={showLabels && explodeProgress > 0.3}
        />
      ))}
    </group>
  );
}

export { PHONE_COMPONENTS, LAPTOP_COMPONENTS };
export type { ComponentConfig, DeviceType };
