"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "./icons";

/**
 * Stylised map of the delivery area (Onipanu → Yaba, Lagos) drawn in SVG, so it needs no map
 * provider or API key. The rider moves along `ROUTE` by `progress` (0 → 1).
 * To switch to a real map later, keep the same props and render Mapbox / Google Maps here.
 */
const W = 1000;
const H = 700;
export const ROUTE = "M 180 120 L 330 230 L 430 300 L 520 360 L 560 430 L 590 520 L 610 590 L 690 606";
const STORE = { x: 180, y: 120 };
/** area that must be visible at zoom 1 (route plus labels) */
const FIT = { w: 720, h: 700 };
const ROUTE_CENTER = { x: 440, y: 375 };
const HOME = { x: 690, y: 606 };

const ICON = {
  bike: '<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M6 17h5l3-6h3M9 8h3l2 3M15 7h3"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>',
  home: '<path d="M3 11 12 4l9 7v9H3z"/>',
};

export function DeliveryMap({
  progress,
  showRider,
  homeLabel,
  initialZoom = 1,
  follow: followDefault = false,
  className = "",
}: {
  progress: number;
  showRider: boolean;
  homeLabel: string;
  initialZoom?: number;
  follow?: boolean;
  className?: string;
}) {
  const routeRef = useRef<SVGPathElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [len, setLen] = useState(0);
  const [rider, setRider] = useState(STORE);
  const [zoom, setZoom] = useState(initialZoom);
  const [follow, setFollow] = useState(followDefault);
  const [pan, setPan] = useState({ x: ROUTE_CENTER.x, y: ROUTE_CENTER.y });
  const [size, setSize] = useState({ w: 800, h: 600 });
  const [cam, setCam] = useState({ x: ROUTE_CENTER.x, y: ROUTE_CENTER.y, z: initialZoom });
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  useLayoutEffect(() => {
    if (routeRef.current) setLen(routeRef.current.getTotalLength());
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width || 800, h: e.contentRect.height || 600 }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const path = routeRef.current;
    if (!path || !len) return;
    const pt = path.getPointAtLength(len * Math.min(1, Math.max(0, progress)));
    setRider({ x: pt.x, y: pt.y });
  }, [progress, len]);

  // Camera target: follow the rider, or wherever the user panned to.
  const target = follow ? (showRider ? rider : HOME) : pan;
  const camRef = useRef(cam);
  const tx = target.x;
  const ty = target.y;
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const c = camRef.current;
      const n = { x: c.x + (tx - c.x) * 0.12, y: c.y + (ty - c.y) * 0.12, z: c.z + (zoom - c.z) * 0.15 };
      const settled = Math.abs(n.x - tx) < 0.3 && Math.abs(n.y - ty) < 0.3 && Math.abs(n.z - zoom) < 0.002;
      camRef.current = settled ? { x: tx, y: ty, z: zoom } : n;
      setCam(camRef.current);
      if (!settled) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [tx, ty, zoom]);

  // Fit the whole route at zoom 1 whatever the box shape, then zoom in from there.
  const aspect = size.w / size.h;
  const baseW = Math.max(FIT.w, FIT.h * aspect);
  const vw = baseW / cam.z;
  const vh = vw / aspect;
  const k = vw / size.w; // svg units per screen pixel: keeps pins and labels the same size
  const viewBox = `${cam.x - vw / 2} ${cam.y - vh / 2} ${vw} ${vh}`;

  return (
    <div ref={boxRef} className={`relative overflow-hidden bg-[#ECECE5] ${className}`}>
      <svg
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid meet"
        className="h-full w-full cursor-grab touch-none select-none active:cursor-grabbing"
        role="img"
        aria-label="Map showing the rider’s route from our store to your address"
        onPointerDown={(e) => {
          (e.currentTarget as Element).setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, px: cam.x, py: cam.y };
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const dx = (e.clientX - drag.current.x) * k;
          const dy = (e.clientY - drag.current.y) * k;
          if (follow && Math.hypot(dx, dy) < 4 * k) return;
          if (follow) setFollow(false);
          const x = clamp(drag.current.px - dx, -100, W + 100);
          const y = clamp(drag.current.py - dy, -100, H + 100);
          setPan({ x, y });
          camRef.current = { x, y, z: camRef.current.z };
          setCam(camRef.current);
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <g>
          <rect x={-600} y={-600} width={W + 1200} height={H + 1200} fill="#ECECE5" />

          {/* minor street grid */}
          <g transform="rotate(-7 500 350)" stroke="#FFFFFF" strokeOpacity="0.75" strokeWidth="5">
            {Array.from({ length: 40 }, (_, i) => (
              <line key={`v${i}`} x1={-600 + i * 58} y1={-600} x2={-600 + i * 58} y2={1300} />
            ))}
            {Array.from({ length: 34 }, (_, i) => (
              <line key={`h${i}`} x1={-600} y1={-600 + i * 58} x2={1600} y2={-600 + i * 58} />
            ))}
          </g>

          {/* parks and campus */}
          <rect x="705" y="520" width="120" height="110" rx="18" fill="#DCE6D0" />
          <rect x="250" y="520" width="110" height="80" rx="16" fill="#DCE6D0" />
          <rect x="60" y="300" width="90" height="120" rx="16" fill="#DCE6D0" />

          {/* lagoon */}
          <path d="M 815 -600 L 1700 -600 L 1700 1300 L 700 1300 C 740 1000 760 820 790 700 C 820 610 870 540 850 440 C 830 340 910 260 880 170 C 860 100 845 50 815 -600 Z" fill="#D3E0E5" />

          {/* major roads: casing then fill */}
          {[
            "M -300 -190 L 180 120 L 330 230 L 430 300 L 520 360 L 640 430 L 790 480",
            "M 520 360 L 560 430 L 590 520 L 610 590 L 680 1000",
            "M 280 1000 L 470 520 L 560 430",
            "M -500 600 L 300 470 L 470 520",
            "M 610 590 L 700 606 L 780 620",
            "M 520 360 L 560 200 L 640 -500",
          ].map((d) => (
            <g key={d}>
              <path d={d} fill="none" stroke="#D8D8CF" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
              <path d={d} fill="none" stroke="#FFFFFF" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          ))}
          {/* Third Mainland Bridge over the lagoon */}
          <path d="M 640 -500 C 700 -100 760 150 800 280 C 830 360 860 400 900 420 L 1600 820" fill="none" stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="14" strokeLinecap="round" />

          {/* labels */}
          <g fontFamily="var(--font-jetbrains), monospace" fontSize={11 * k} letterSpacing="0.14em" fill="#9A9DA6">
            <text x="250" y="160" transform="rotate(36 250 160)">IKORODU RD</text>
            <text x="575" y="470" transform="rotate(72 575 470)">HERBERT MACAULAY WAY</text>
            <text x="760" y="160" transform="rotate(60 760 160)">THIRD MAINLAND BRIDGE</text>
            <text x="120" y="488" transform="rotate(-9 120 488)">FUNSHO WILLIAMS AVE</text>
            <text x="395" y="640" transform="rotate(-66 395 640)">MURTALA MUHAMMED WAY</text>
          </g>
          <g fontFamily="var(--font-jetbrains), monospace" fontSize={13 * k} letterSpacing="0.24em" fill="#6B6E77" fontWeight="500">
            <text x="70" y="200">ONIPANU</text>
            <text x="310" y="330">FADEYI</text>
            <text x="440" y="400">JIBOWU</text>
            <text x="655" y="500">YABA</text>
            <text x="640" y="330">EBUTE METTA</text>
            <text x="180" y="640">SURULERE</text>
            <text x="738" y="580" fontSize={10 * k}>UNILAG</text>
          </g>
          <text x="905" y="330" transform="rotate(-70 905 330)" fontFamily="var(--font-jetbrains), monospace" fontSize={12 * k} letterSpacing="0.3em" fill="#9FB3BB">
            LAGOS LAGOON
          </text>

          {/* route: remaining (dashed) and travelled (solid) */}
          <path ref={routeRef} d={ROUTE} fill="none" stroke="#8DBE00" strokeWidth={6 * k} strokeDasharray={`${2 * k} ${12 * k}`} strokeLinecap="round" strokeLinejoin="round" />
          {len > 0 && (
            <path
              d={ROUTE}
              fill="none"
              stroke="#0E0F12"
              strokeWidth={7 * k}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={`${len * (showRider ? progress : 0)} ${len}`}
            />
          )}

          {/* store */}
          <g transform={`translate(${STORE.x} ${STORE.y}) scale(${k})`}>
            <rect x="-20" y="-20" width="40" height="40" rx="12" fill="#C9FF3C" stroke="#0E0F12" strokeWidth="2" />
            <svg x="-11" y="-11" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0A0B0D" strokeWidth="2" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: ICON.bolt }} />
            <Chip y={-46} text="volt. store" />
          </g>

          {/* home */}
          <g transform={`translate(${HOME.x} ${HOME.y}) scale(${k})`}>
            <circle r="30" fill="#0E0F12" opacity="0.12" className="animate-ping" style={{ transformBox: "fill-box", transformOrigin: "center", animationDuration: "2.4s" }} />
            <circle r="18" fill="#0E0F12" />
            <svg x="-9" y="-9" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: ICON.home }} />
            <Chip y={-44} text={homeLabel} />
          </g>

          {/* rider */}
          {showRider && (
            <g style={{ transform: `translate(${rider.x}px, ${rider.y}px) scale(${k})`, transition: "transform 900ms linear" }}>
              <circle r="34" fill="#C9FF3C" opacity="0.45" className="animate-ping" style={{ transformBox: "fill-box", transformOrigin: "center", animationDuration: "1.8s" }} />
              <circle r="22" fill="#FFFFFF" stroke="#0E0F12" strokeWidth="2.5" />
              <svg x="-12" y="-12" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0E0F12" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: ICON.bike }} />
            </g>
          )}
        </g>
      </svg>

      {/* controls */}
      <div className="absolute right-3 top-3 flex flex-col overflow-hidden rounded-2xl border border-black/[0.08] bg-white shadow-sm md:right-5 md:top-5">
        <button aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(3, +(z + 0.4).toFixed(1)))} className="grid h-11 w-11 place-items-center border-b border-black/[0.06] hover:bg-ground">
          <Icon name="plus" size={18} strokeWidth={2} />
        </button>
        <button aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(1, +(z - 0.4).toFixed(1)))} className="grid h-11 w-11 place-items-center hover:bg-ground">
          <Icon name="minus" size={18} strokeWidth={2} />
        </button>
      </div>
      <button
        onClick={() => {
          setFollow(true);
          setZoom((z) => Math.max(z, 1.8));
        }}
        aria-pressed={follow}
        className={`absolute bottom-3 right-3 flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-bold shadow-sm transition md:bottom-5 md:right-5 ${follow ? "border-ink bg-ink text-white" : "border-black/[0.08] bg-white text-ink"}`}
      >
        <Icon name="locate" size={18} />
        {showRider ? "Follow rider" : "Centre"}
      </button>
    </div>
  );
}

function Chip({ y, text }: { y: number; text: string }) {
  const w = text.length * 7.4 + 24;
  return (
    <g transform={`translate(0 ${y})`}>
      <rect x={-w / 2} y="-14" width={w} height="28" rx="14" fill="#FFFFFF" stroke="#0E0F12" strokeOpacity="0.1" />
      <text textAnchor="middle" y="5" fontSize="13" fontWeight="700" fill="#0E0F12" fontFamily="var(--font-manrope), sans-serif">
        {text}
      </text>
    </g>
  );
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
