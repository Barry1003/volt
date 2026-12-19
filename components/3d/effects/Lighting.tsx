"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

function StudioEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const room = new RoomEnvironment();
    const pmrem = new THREE.PMREMGenerator(gl);
    const environment = pmrem.fromScene(room).texture;
    const previousEnvironment = scene.environment;
    // Three scenes are mutable; the environment is restored when this canvas unmounts.
    // eslint-disable-next-line react-hooks/immutability
    scene.environment = environment;

    return () => {
      scene.environment = previousEnvironment;
      environment.dispose();
      pmrem.dispose();
      room.dispose();
    };
  }, [gl, scene]);

  return null;
}

export function DramaticLighting({ intensity = 1 }: { intensity?: number }) {
  return (
    <>
      <StudioEnvironment />
      <ambientLight intensity={0.15 * intensity} color="#e8e0d8" />
      {/* Key light — warm white, top-right */}
      <directionalLight
        position={[4, 6, 3]}
        intensity={1.8 * intensity}
        color="#fff5e6"
        castShadow={false}
      />
      {/* Fill light — cool, left */}
      <directionalLight
        position={[-5, 3, 2]}
        intensity={0.6 * intensity}
        color="#d0e0f0"
      />
      {/* Neutral rim light keeps metal edges visible without tinting the product. */}
      <directionalLight
        position={[0, 2, -5]}
        intensity={0.45 * intensity}
        color="#e6edf8"
      />
      {/* Bottom fill to soften shadows */}
      <directionalLight
        position={[0, -3, 2]}
        intensity={0.2 * intensity}
        color="#ffffff"
      />
    </>
  );
}
