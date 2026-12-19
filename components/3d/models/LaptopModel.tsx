"use client";

import { useRef, useMemo, useEffect } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { type ComponentConfig } from "./device-data";

type Props = {
  components: ComponentConfig[];
  bodyColor: string;
  explodeProgress?: number;
  autoRotate?: boolean;
  autoRotateSpeed?: number;
};

function lerp3(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function DeviceComponent({ config, explodeProgress = 0 }: { config: ComponentConfig; explodeProgress: number }) {
  const pos = lerp3(config.offset, config.explodedOffset, explodeProgress);
  const radius = Math.min(0.08, ...config.size.map((dimension) => dimension * 0.45));
  return (
    <group position={pos}>
      <RoundedBox args={config.size} radius={radius} smoothness={4}>
        <meshPhysicalMaterial
          color={config.color}
          metalness={config.metalness}
          roughness={config.roughness}
          transparent={config.transparent ?? false}
          opacity={config.opacity ?? 1}
          clearcoat={config.clearcoat ?? 0}
          clearcoatRoughness={0.15}
          envMapIntensity={0.6}
        />
      </RoundedBox>
    </group>
  );
}

function Hinge({ bodyColor, explodeProgress = 0 }: { bodyColor: string; explodeProgress: number }) {
  const opacity = 1 - explodeProgress;
  if (opacity < 0.05) return null;
  return (
    <mesh position={[0, -0.5, -1.8]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.08, 0.08, 5.2, 12]} />
      <meshPhysicalMaterial color={bodyColor} metalness={0.8} roughness={0.2} transparent opacity={opacity} />
    </mesh>
  );
}

function Trackpad({ bodyColor }: { bodyColor: string }) {
  return (
    <group position={[0, -0.47, 0.6]}>
      <RoundedBox args={[2.4, 0.02, 1.4]} radius={0.06} smoothness={3}>
        <meshPhysicalMaterial
          color={bodyColor}
          metalness={0.7}
          roughness={0.25}
          clearcoat={0.3}
        />
      </RoundedBox>
    </group>
  );
}

function KeyboardGrid() {
  const keys = useMemo(() => {
    const rows = 5;
    const cols = 12;
    const keyW = 0.32;
    const keyD = 0.28;
    const gap = 0.04;
    const positions: [number, number, number][] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = (c - (cols - 1) / 2) * (keyW + gap);
        const z = (r - (rows - 1) / 2) * (keyD + gap) - 0.5;
        positions.push([x, -0.46, z]);
      }
    }
    return positions;
  }, []);

  return (
    <group>
      {keys.map((pos, i) => (
        <mesh key={i} position={pos}>
          <boxGeometry args={[0.3, 0.02, 0.26]} />
          <meshStandardMaterial color="#1e1e22" metalness={0.3} roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

function DisplayBezel() {
  const wallpaper = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 720;
    const ctx = canvas.getContext("2d")!;
    const gradient = ctx.createLinearGradient(0, 0, 1024, 720);
    gradient.addColorStop(0, "#14142e");
    gradient.addColorStop(0.44, "#413b86");
    gradient.addColorStop(0.8, "#a16e87");
    gradient.addColorStop(1, "#292350");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1024, 720);
    for (let i = 0; i < 5; i++) {
      const glow = ctx.createRadialGradient(210 + i * 160, 670 - i * 85, 15, 210 + i * 160, 670 - i * 85, 350);
      glow.addColorStop(0, ["#eea3d4", "#8d80e9", "#c6b6ff", "#e3a4a2", "#f1c5a9"][i]);
      glow.addColorStop(0.45, "rgba(108,88,180,.55)");
      glow.addColorStop(1, "rgba(8,8,30,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 1024, 720);
    }
    const result = new THREE.CanvasTexture(canvas);
    result.colorSpace = THREE.SRGBColorSpace;
    result.anisotropy = 8;
    return result;
  }, []);
  useEffect(() => () => wallpaper.dispose(), [wallpaper]);

  return (
    <group position={[0, 1.5, -1.9]}>
      <RoundedBox args={[5.6, 3.8, 0.12]} radius={0.1} smoothness={3}>
        <meshPhysicalMaterial color="#1a1a1c" metalness={0.6} roughness={0.3} />
      </RoundedBox>
      <mesh position={[0, 0, 0.065]}>
        <planeGeometry args={[5.38, 3.56]} />
        <meshBasicMaterial map={wallpaper} toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.83, 0.07]}>
        <circleGeometry args={[0.032, 16]} />
        <meshBasicMaterial color="#060708" />
      </mesh>
    </group>
  );
}

export function LaptopModel({ components, bodyColor, explodeProgress = 0, autoRotate = false, autoRotateSpeed = 0.3 }: Props) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (autoRotate && groupRef.current) {
      groupRef.current.rotation.y = Math.sin(clock.elapsedTime * autoRotateSpeed) * 0.08;
    }
  });

  const mainComponents = useMemo(
    () => components.filter((c) => c.name !== "display-panel"),
    [components],
  );
  const displayConfig = components.find((c) => c.name === "display-panel");

  return (
    <group ref={groupRef} rotation={[0.15, 0, 0]}>
      {/* Display lid — angled at ~110° when assembled */}
      <group rotation={explodeProgress > 0.05 ? [0, 0, 0] : [-0.35, 0, 0]}>
        {explodeProgress < 0.05 && <DisplayBezel />}
        {displayConfig && explodeProgress >= 0.05 && (
          <DeviceComponent config={displayConfig} explodeProgress={explodeProgress} />
        )}
      </group>

      {/* Base components */}
      {mainComponents.filter((c) => explodeProgress >= 0.05 || c.name === "chassis" || c.name === "keyboard").map((c) => (
        <DeviceComponent key={c.name} config={c} explodeProgress={explodeProgress} />
      ))}

      <Hinge bodyColor={bodyColor} explodeProgress={explodeProgress} />
      {explodeProgress < 0.1 && (
        <>
          <KeyboardGrid />
          <Trackpad bodyColor={bodyColor} />
        </>
      )}
    </group>
  );
}
