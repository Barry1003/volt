"use client";

import dynamic from "next/dynamic";
import { Suspense, type ReactNode } from "react";
import type { CanvasProps } from "@react-three/fiber";

const CanvasInner = dynamic(() => import("./CanvasInner"), { ssr: false });

type Props = {
  children: ReactNode;
  className?: string;
  fallback?: ReactNode;
  onPerformanceDrop?: () => void;
  camera?: CanvasProps["camera"];
};

export function DeviceCanvas({ children, className, fallback, onPerformanceDrop, camera }: Props) {
  return (
    <Suspense fallback={fallback ?? <FallbackPlaceholder />}>
      <CanvasInner className={className} onPerformanceDrop={onPerformanceDrop} camera={camera}>
        {children}
      </CanvasInner>
    </Suspense>
  );
}

function FallbackPlaceholder() {
  return <div className="h-full w-full animate-pulse rounded-xl bg-ink/5" />;
}
