"use client";

import { Canvas, type CanvasProps } from "@react-three/fiber";
import { AdaptiveDpr, Preload, PerformanceMonitor } from "@react-three/drei";
import { type ReactNode, useCallback, useState } from "react";

type Props = {
  children: ReactNode;
  className?: string;
  onPerformanceDrop?: () => void;
  camera?: CanvasProps["camera"];
};

export default function CanvasInner({ children, className, onPerformanceDrop, camera }: Props) {
  const [degraded, setDegraded] = useState(false);

  const onDecline = useCallback(() => {
    setDegraded(true);
    onPerformanceDrop?.();
  }, [onPerformanceDrop]);

  return (
    <Canvas
      camera={camera ?? { position: [0, 1, 8], fov: 40 }}
      gl={{ antialias: !degraded, alpha: true, powerPreference: "high-performance" }}
      dpr={degraded ? 1 : [1, 1.5]}
      className={className}
      style={{ background: "transparent" }}
    >
      <AdaptiveDpr pixelated />
      <PerformanceMonitor onDecline={onDecline} />
      <Preload all />
      {children}
    </Canvas>
  );
}
