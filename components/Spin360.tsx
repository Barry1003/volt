"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/**
 * Drag-to-rotate product viewer.
 *
 * - With `frames` (24–36 photos shot around the device), dragging scrubs through them: a true 360°.
 * - With a single image, the device turns in 3D (perspective and a moving floor shadow)
 *   and springs back when released. It sways gently while idle to show it can be dragged.
 */
export function Spin360({
  image,
  frames,
  alt,
  zoom = { scale: 1, origin: "50% 50%" },
  priority,
  sizes = "(min-width: 1024px) 60vw, 100vw",
  className = "",
  onDragStateChange,
}: {
  image: string;
  frames?: string[];
  alt: string;
  zoom?: { scale: number; origin: string };
  priority?: boolean;
  sizes?: string;
  className?: string;
  onDragStateChange?: (dragging: boolean) => void;
}) {
  const multi = !!frames && frames.length > 1;
  const [rot, setRot] = useState({ x: 0, y: 0 });
  const [frame, setFrame] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [touched, setTouched] = useState(false);
  const start = useRef<{ x: number; y: number; frame: number } | null>(null);

  // Preload every frame so scrubbing never flickers.
  useEffect(() => {
    if (!multi) return;
    frames!.forEach((src) => {
      const img = new window.Image();
      img.src = src;
    });
  }, [multi, frames]);

  const down = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, y: e.clientY, frame };
    setDragging(true);
    setTouched(true);
    onDragStateChange?.(true);
  };
  const move = (e: React.PointerEvent) => {
    if (!start.current) return;
    const dx = e.clientX - start.current.x;
    const dy = e.clientY - start.current.y;
    if (multi) {
      const n = frames!.length;
      setFrame((((start.current.frame + Math.round(-dx / 10)) % n) + n) % n);
    } else {
      setRot({ y: clamp(dx * 0.35, -38, 38), x: clamp(-dy * 0.12, -10, 10) });
    }
  };
  const up = () => {
    start.current = null;
    setDragging(false);
    onDragStateChange?.(false);
    if (!multi) setRot({ x: 0, y: 0 });
  };

  const idleSway = !multi && !dragging && !touched;

  return (
    <div
      className={`relative h-full w-full cursor-grab touch-pan-y select-none active:cursor-grabbing ${className}`}
      style={{ perspective: 1400 }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      role="img"
      aria-label={`${alt}. Drag to rotate.`}
    >
      {/* floor shadow moves against the turn for depth */}
      <div
        aria-hidden
        className="absolute bottom-[6%] left-1/2 h-[6%] w-[55%] rounded-[50%] bg-black/25 blur-xl transition-transform duration-500"
        style={{ transform: `translateX(calc(-50% + ${-rot.y * 1.2}px)) scaleX(${1 - Math.abs(rot.y) / 160})` }}
      />
      <div
        className={`absolute inset-0 [transform-style:preserve-3d] ${idleSway ? "animate-[sway_6s_ease-in-out_infinite]" : ""}`}
        style={{
          transform: idleSway ? undefined : `rotateX(${rot.x}deg) rotateY(${rot.y}deg)`,
          transition: dragging ? "none" : "transform 700ms cubic-bezier(.2,.8,.2,1)",
        }}
      >
        <div
          className="absolute inset-0 transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)]"
          style={{ transform: `scale(${zoom.scale})`, transformOrigin: zoom.origin }}
        >
          <Image
            src={multi ? frames![frame] : image}
            alt={alt}
            fill
            priority={priority}
            draggable={false}
            sizes={sizes}
            className="pointer-events-none object-contain p-[8%]"
          />
        </div>
      </div>
    </div>
  );
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
