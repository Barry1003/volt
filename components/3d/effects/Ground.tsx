"use client";

import { ContactShadows } from "@react-three/drei";

export function Ground({ visible = true }: { visible?: boolean }) {
  if (!visible) return null;
  return (
    <ContactShadows
      position={[0, -2.5, 0]}
      opacity={0.35}
      scale={12}
      blur={2.5}
      far={4}
      color="#000000"
    />
  );
}
