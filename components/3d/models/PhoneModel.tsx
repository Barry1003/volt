"use client";

import { useEffect, useRef, useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RoundedBox, useTexture } from "@react-three/drei";
import { PHONE_APPEARANCES, type ComponentConfig, type PhoneAppearance, type PhonePhotoCrop } from "./device-data";

type Props = {
  slug: string;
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
  // RoundedBox extrudes by depth - 2 * radius, so the bevel must fit thin layers.
  const radius = Math.min(0.12, ...config.size.map((dimension) => dimension * 0.45));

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
          clearcoatRoughness={0.1}
          envMapIntensity={0.8}
        />
      </RoundedBox>
      {config.name === "battery" && (
        <mesh position={[0, 0, config.size[2] / 2 + 0.006]}>
          <planeGeometry args={[config.size[0] * 0.8, config.size[1] * 0.82]} />
          <meshStandardMaterial color="#15191e" metalness={0.3} roughness={0.65} />
        </mesh>
      )}
      {config.name === "logic-board" && (
        <group position={[0, 0, config.size[2] / 2 + 0.02]}>
          <mesh>
            <boxGeometry args={[0.72, 0.72, 0.04]} />
            <meshStandardMaterial color="#111418" metalness={0.45} roughness={0.45} />
          </mesh>
          <mesh position={[0.55, -0.45, 0]}>
            <boxGeometry args={[0.4, 0.55, 0.025]} />
            <meshStandardMaterial color="#a69e86" metalness={0.7} roughness={0.35} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function croppedTexture(source: THREE.Texture, crop: PhonePhotoCrop, mirrorX = false): THREE.Texture {
  const image = source.image as HTMLImageElement;
  const texture = source.clone();
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.repeat.set((mirrorX ? -1 : 1) * crop.width / image.width, crop.height / image.height);
  texture.offset.set((crop.x + (mirrorX ? crop.width : 0)) / image.width, 1 - (crop.y + crop.height) / image.height);
  texture.needsUpdate = true;
  return texture;
}

function PhotoPanels({ appearance, frontPosition, backPosition }: {
  appearance: PhoneAppearance;
  frontPosition: [number, number, number];
  backPosition: [number, number, number];
}) {
  const source = useTexture(appearance.image);
  const textures = useMemo(() => ({
    front: appearance.front ? croppedTexture(source, appearance.front) : null,
    back: appearance.back ? croppedTexture(source, appearance.back, true) : null,
  }), [source, appearance]);

  useEffect(() => () => {
    textures.front?.dispose();
    textures.back?.dispose();
  }, [textures]);

  return (
    <>
      {textures.front && (
        <mesh position={frontPosition}>
          <planeGeometry args={[2.37, 4.92]} />
          <meshBasicMaterial map={textures.front} transparent alphaTest={0.05} toneMapped={false} />
        </mesh>
      )}
      {textures.back && (
        <mesh position={backPosition} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[2.37, 4.92]} />
          <meshBasicMaterial map={textures.back} transparent alphaTest={0.05} toneMapped={false} />
        </mesh>
      )}
    </>
  );
}

function FallbackFront({ position }: { position: [number, number, number] }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 1024;
    const context = canvas.getContext("2d")!;
    const background = context.createLinearGradient(0, 0, 512, 1024);
    background.addColorStop(0, "#101a2b");
    background.addColorStop(0.55, "#28143c");
    background.addColorStop(1, "#080e1b");
    context.fillStyle = background;
    context.fillRect(0, 0, 512, 1024);
    const glow = context.createRadialGradient(390, 680, 40, 390, 680, 550);
    glow.addColorStop(0, "#4a2b87");
    glow.addColorStop(0.55, "#16506d");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    context.fillStyle = glow;
    context.fillRect(0, 0, 512, 1024);
    context.fillStyle = "#03050a";
    context.beginPath();
    context.roundRect(155, 0, 202, 47, [0, 0, 24, 24]);
    context.fill();
    const result = new THREE.CanvasTexture(canvas);
    result.colorSpace = THREE.SRGBColorSpace;
    return result;
  }, []);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh position={position}>
      <planeGeometry args={[2.32, 4.88]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

function ProductPhoto({ image, width }: { image: string; width: number }) {
  const texture = useTexture(image);
  return (
    <mesh>
      <planeGeometry args={[width, 4.9]} />
      <meshBasicMaterial map={texture} transparent alphaTest={0.05} toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

function CameraLens({ position, radius = 0.2 }: { position: [number, number, number]; radius?: number }) {
  return (
    <group position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius, radius, 0.15, 40]} />
        <meshPhysicalMaterial color="#0a0c12" metalness={0.75} roughness={0.12} clearcoat={1} />
      </mesh>
      <mesh position={[0, 0, -0.085]}>
        <torusGeometry args={[radius * 0.85, 0.028, 12, 48]} />
        <meshPhysicalMaterial color="#8f9aab" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0.025, 0.025, -0.088]}>
        <circleGeometry args={[radius * 0.43, 32]} />
        <meshPhysicalMaterial color="#223d58" metalness={0.48} roughness={0.1} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function CameraBump({ explodeProgress = 0, offset, bodyColor }: { explodeProgress: number; offset: [number, number, number]; bodyColor: string }) {
  const explodedOffset: [number, number, number] = [-2.8, 3.2, -2.2];
  const pos = lerp3(offset, explodedOffset, explodeProgress);

  return (
    <group position={pos}>
      {/* Housing */}
      <RoundedBox args={[1.3, 1.3, 0.25]} radius={0.1} smoothness={4}>
        <meshPhysicalMaterial color={bodyColor} metalness={0.68} roughness={0.29} clearcoat={0.25} />
      </RoundedBox>
      {/* Lenses */}
      <CameraLens position={[-0.25, 0.25, -0.08]} radius={0.22} />
      <CameraLens position={[0.25, 0.25, -0.08]} radius={0.22} />
      <CameraLens position={[-0.25, -0.25, -0.08]} radius={0.18} />
      {/* Flash LED */}
      <mesh position={[0.25, -0.25, -0.1]}>
        <circleGeometry args={[0.08, 12]} />
        <meshStandardMaterial color="#f5e6c8" emissive="#f5e6c8" emissiveIntensity={0.3} />
      </mesh>
    </group>
  );
}

function SideButtons({ bodyColor }: { bodyColor: string }) {
  return (
    <group>
      {/* Power button — right side */}
      <mesh position={[1.22, 0.6, -0.08]}>
        <boxGeometry args={[0.05, 0.5, 0.08]} />
        <meshPhysicalMaterial color={bodyColor} metalness={0.9} roughness={0.15} />
      </mesh>
      {/* Volume — left side */}
      <mesh position={[-1.22, 0.8, -0.08]}>
        <boxGeometry args={[0.05, 0.3, 0.08]} />
        <meshPhysicalMaterial color={bodyColor} metalness={0.9} roughness={0.15} />
      </mesh>
      <mesh position={[-1.22, 0.3, -0.08]}>
        <boxGeometry args={[0.05, 0.3, 0.08]} />
        <meshPhysicalMaterial color={bodyColor} metalness={0.9} roughness={0.15} />
      </mesh>
    </group>
  );
}

export function PhoneModel({ slug, components, bodyColor, explodeProgress = 0, autoRotate = false, autoRotateSpeed = 0.3 }: Props) {
  const groupRef = useRef<THREE.Group>(null);
  const rotationTime = useRef(0);
  const appearance = PHONE_APPEARANCES[slug];

  useFrame((_, delta) => {
    if (autoRotate && groupRef.current) {
      rotationTime.current += delta * autoRotateSpeed;
      groupRef.current.rotation.y = Math.sin(rotationTime.current) * 0.22;
    }
  });

  const mainComponents = useMemo(
    () => components.filter((c) => c.name !== "camera-module"),
    [components],
  );

  const cameraConfig = components.find((c) => c.name === "camera-module");
  const displayConfig = components.find((c) => c.name === "display");
  const rearConfig = components.find((c) => c.name === "rear-enclosure");
  const displayPosition = displayConfig && lerp3(displayConfig.offset, displayConfig.explodedOffset, explodeProgress);
  const rearPosition = rearConfig && lerp3(rearConfig.offset, rearConfig.explodedOffset, explodeProgress);
  const frontPosition: [number, number, number] = displayPosition
    ? [displayPosition[0], displayPosition[1], displayPosition[2] + displayConfig!.size[2] / 2 + 0.015]
    : [0, 0, 0.115];
  const backPosition: [number, number, number] = rearPosition
    ? [rearPosition[0], rearPosition[1], rearPosition[2] - rearConfig!.size[2] / 2 - 0.015]
    : [0, 0, -0.29];

  // These paired views cannot be represented by the generic slab geometry.
  if (slug === "galaxy-z-flip5") {
    return <group ref={groupRef}><ProductPhoto image="/products/galaxy-z-flip5.webp" width={3.87} /></group>;
  }
  if (slug === "iphone-13" && explodeProgress < 0.05) {
    return <group ref={groupRef}><ProductPhoto image="/products/iphone-13.webp" width={3.67} /></group>;
  }

  return (
    <group ref={groupRef}>
      {explodeProgress < 0.05 && (
        <RoundedBox args={[2.43, 5.03, 0.38]} radius={0.16} smoothness={6} position={[0, 0, -0.08]}>
          <meshPhysicalMaterial color={bodyColor} metalness={0.65} roughness={0.3} clearcoat={0.3} />
        </RoundedBox>
      )}
      {explodeProgress >= 0.05 && mainComponents.map((c) => (
        <DeviceComponent key={c.name} config={c} explodeProgress={explodeProgress} />
      ))}
      {appearance && <PhotoPanels appearance={appearance} frontPosition={frontPosition} backPosition={backPosition} />}
      {!appearance?.front && <FallbackFront position={frontPosition} />}
      {cameraConfig && (explodeProgress >= 0.05 || !appearance?.back) && (
        <CameraBump explodeProgress={explodeProgress} offset={cameraConfig.offset} bodyColor={bodyColor} />
      )}
      {explodeProgress < 0.1 && <SideButtons bodyColor={bodyColor} />}
    </group>
  );
}
