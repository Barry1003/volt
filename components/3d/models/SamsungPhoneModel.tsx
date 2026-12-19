"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import type { ComponentConfig } from "./device-data";

type Props = {
  components: ComponentConfig[];
  bodyColor: string;
  explodeProgress?: number;
  autoRotate?: boolean;
};

function between(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function useSamsungWallpaper() {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d")!;
    const base = ctx.createLinearGradient(0, 0, 512, 1024);
    base.addColorStop(0, "#353338");
    base.addColorStop(0.34, "#e0d8c9");
    base.addColorStop(0.7, "#aaa69e");
    base.addColorStop(1, "#383a3e");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 1024);

    const facets: { points: [number, number][]; colors: [string, string] }[] = [
      { points: [[-40, 0], [540, 0], [155, 360]], colors: ["#0c1018", "#9b9995"] },
      { points: [[-20, 170], [310, 335], [60, 690]], colors: ["#f7f3e8", "#464448"] },
      { points: [[510, 0], [145, 370], [515, 560]], colors: ["#c8c4b8", "#25272d"] },
      { points: [[90, 425], [510, 220], [485, 815]], colors: ["#10141a", "#dfd9c9"] },
      { points: [[-30, 680], [250, 490], [520, 940]], colors: ["#c5c0b5", "#47494b"] },
      { points: [[-20, 890], [520, 720], [520, 1060]], colors: ["#e8e3d7", "#686965"] },
    ];
    for (const facet of facets) {
      const gradient = ctx.createLinearGradient(facet.points[0][0], facet.points[0][1], facet.points[2][0], facet.points[2][1]);
      gradient.addColorStop(0, facet.colors[0]);
      gradient.addColorStop(1, facet.colors[1]);
      ctx.beginPath();
      ctx.moveTo(...facet.points[0]);
      ctx.lineTo(...facet.points[1]);
      ctx.lineTo(...facet.points[2]);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    const sheen = ctx.createLinearGradient(0, 0, 512, 0);
    sheen.addColorStop(0, "rgba(255,255,255,0.24)");
    sheen.addColorStop(0.25, "rgba(255,255,255,0)");
    sheen.addColorStop(0.85, "rgba(0,0,0,0)");
    sheen.addColorStop(1, "rgba(0,0,0,0.22)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 512, 1024);
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.font = "600 24px Arial, sans-serif";
    ctx.fillText("12:24", 30, 54);
    ctx.fillRect(425, 34, 25, 12);
    ctx.fillRect(457, 29, 24, 17);
    ctx.fillStyle = "rgba(15,18,23,0.8)";
    ctx.fillRect(475, 34, 3, 7);
    const result = new THREE.CanvasTexture(canvas);
    result.colorSpace = THREE.SRGBColorSpace;
    result.anisotropy = 8;
    return result;
  }, []);

  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function Lens({ x, y, radius = 0.19 }: { x: number; y: number; radius?: number }) {
  return (
    <group position={[x, y, -0.058]}>
      <mesh>
        <torusGeometry args={[radius, 0.035, 12, 48]} />
        <meshPhysicalMaterial color="#b9b3aa" metalness={0.9} roughness={0.19} />
      </mesh>
      <mesh position={[0, 0, -0.01]}>
        <circleGeometry args={[radius - 0.02, 48]} />
        <meshPhysicalMaterial color="#080b10" metalness={0.45} roughness={0.12} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0.035, 0.025, -0.018]}>
        <circleGeometry args={[radius * 0.46, 32]} />
        <meshPhysicalMaterial color="#192c40" metalness={0.4} roughness={0.06} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-0.05, 0.065, -0.023]}>
        <circleGeometry args={[radius * 0.2, 24]} />
        <meshBasicMaterial color="#86a5bd" transparent opacity={0.58} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function CameraArray({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <Lens x={0.29} y={0.61} />
      <Lens x={0.29} y={0.04} />
      <Lens x={0.29} y={-0.53} />
      <Lens x={-0.29} y={0.45} radius={0.12} />
      <Lens x={-0.29} y={-0.2} radius={0.11} />
      <mesh position={[-0.3, -0.57, -0.07]}>
        <circleGeometry args={[0.07, 24]} />
        <meshBasicMaterial color="#f5e8cb" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function Screen({ position, wallpaper }: { position: [number, number, number]; wallpaper: THREE.Texture }) {
  return (
    <group position={position}>
      <RoundedBox args={[2.4, 5.02, 0.105]} radius={0.048} smoothness={7}>
        <meshPhysicalMaterial color="#0b0b0d" metalness={0.25} roughness={0.16} clearcoat={0.65} />
      </RoundedBox>
      <mesh position={[0, 0, 0.058]}>
        <planeGeometry args={[2.28, 4.88]} />
        <meshBasicMaterial map={wallpaper} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.061]}>
        <planeGeometry args={[2.28, 4.88]} />
        <meshPhysicalMaterial color="#ffffff" metalness={0} roughness={0.08} transparent opacity={0.075} depthWrite={false} />
      </mesh>
      <mesh position={[0, 2.29, 0.066]}>
        <circleGeometry args={[0.075, 32]} />
        <meshBasicMaterial color="#050609" />
      </mesh>
      <mesh position={[0.02, 2.295, 0.068]}>
        <circleGeometry args={[0.025, 24]} />
        <meshBasicMaterial color="#1c334c" />
      </mesh>
    </group>
  );
}

function InternalPart({ config, progress }: { config: ComponentConfig; progress: number }) {
  const position = between(config.offset, config.explodedOffset, progress);
  const radius = Math.min(0.045, config.size[2] * 0.4);
  return (
    <group position={position}>
      <RoundedBox args={config.size} radius={radius}>
        <meshPhysicalMaterial color={config.color} metalness={0.12} roughness={0.82} />
      </RoundedBox>
      {config.name === "logic-board" && (
        <group position={[0, 0.2, config.size[2] / 2 + 0.025]}>
          <mesh><boxGeometry args={[0.7, 0.7, 0.05]} /><meshStandardMaterial color="#101317" metalness={0.48} roughness={0.44} /></mesh>
          <mesh position={[0.55, -0.62, 0]}><boxGeometry args={[0.36, 0.28, 0.03]} /><meshStandardMaterial color="#b2a88d" metalness={0.72} roughness={0.36} /></mesh>
        </group>
      )}
    </group>
  );
}

export function SamsungPhoneModel({ components, bodyColor, explodeProgress = 0, autoRotate = false }: Props) {
  const group = useRef<THREE.Group>(null);
  const wallpaper = useSamsungWallpaper();
  const front = between([0, 0, 0.07], [0, 0, 2.8], explodeProgress);
  const rear = between([0, 0, -0.15], [0, 0, -2.8], explodeProgress);
  const camera = between([0.48, 1.53, -0.23], [-2.8, 3.2, -2.2], explodeProgress);

  useFrame(({ clock }) => {
    if (autoRotate && group.current) group.current.rotation.y = Math.sin(clock.elapsedTime * 0.35) * 0.18;
  });

  return (
    <group ref={group}>
      {explodeProgress < 0.05 && (
        <>
          <RoundedBox args={[2.48, 5.08, 0.28]} radius={0.105} smoothness={7} position={[0, 0, -0.04]}>
            <meshPhysicalMaterial color={bodyColor} metalness={0.72} roughness={0.27} clearcoat={0.25} />
          </RoundedBox>
          <mesh position={[1.245, 0.66, -0.04]}><boxGeometry args={[0.035, 0.56, 0.07]} /><meshStandardMaterial color={bodyColor} metalness={0.8} roughness={0.22} /></mesh>
          <mesh position={[1.245, 1.15, -0.04]}><boxGeometry args={[0.035, 0.31, 0.07]} /><meshStandardMaterial color={bodyColor} metalness={0.8} roughness={0.22} /></mesh>
        </>
      )}
      <group position={rear}>
        <RoundedBox args={[2.4, 5.0, 0.09]} radius={0.04} smoothness={6}>
          <meshPhysicalMaterial color={bodyColor} metalness={0.48} roughness={0.41} clearcoat={0.12} />
        </RoundedBox>
      </group>
      {explodeProgress > 0.05 && components.filter((c) => c.name === "battery" || c.name === "logic-board").map((c) => (
        <InternalPart key={c.name} config={c} progress={explodeProgress} />
      ))}
      <Screen position={front} wallpaper={wallpaper} />
      <CameraArray position={camera} />
    </group>
  );
}
