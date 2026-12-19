"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { HeroFeature } from "@/lib/hero-config";

type Point = { x: number; y: number };
type Line = { from: Point; to: Point };

export function HeroFeatureLeaders({ features, viewportWidth, active }: {
  features: HeroFeature[];
  viewportWidth: number;
  active: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLLIElement | null)[]>([]);
  const [lines, setLines] = useState<Line[]>([]);

  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    const measure = () => {
      const rootRect = element.getBoundingClientRect();
      const viewportLeft = rootRect.width * 0.45 - viewportWidth / 2;
      setLines(features.map((feature, index) => {
        const card = cards.current[index]?.getBoundingClientRect();
        const anchor = feature.point;
        return {
          from: { x: card ? card.right - rootRect.left : 0, y: card ? card.top + card.height / 2 - rootRect.top : 0 },
          to: { x: viewportLeft + viewportWidth * anchor.x, y: 70 + 430 * anchor.y },
        };
      }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    cards.current.forEach((card) => { if (card) observer.observe(card); });
    return () => observer.disconnect();
  }, [features, viewportWidth]);

  return (
    <div ref={root} className="pointer-events-none absolute inset-0">
      <svg className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
        {lines.map((line, index) => (
          <g key={index} className="transition-opacity duration-300" opacity={active ? 1 : 0}>
            <path
              d={`M ${line.from.x} ${line.from.y} L ${line.from.x + 13} ${line.from.y} L ${line.to.x} ${line.to.y}`}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.42"
              strokeWidth="1.2"
            />
            <circle cx={line.to.x} cy={line.to.y} r="6" fill="var(--color-surface, white)" stroke="currentColor" strokeWidth="1.5" />
            <circle cx={line.to.x} cy={line.to.y} r="2" fill="currentColor" />
          </g>
        ))}
      </svg>
      <ul className="absolute inset-0">
        {features.map(({ label, value }, index) => (
          <li
            key={`${label}-${index}`}
            ref={(element) => { cards.current[index] = element; }}
            className="absolute left-12 w-fit max-w-[210px] rounded-[10px] border border-line bg-surface/95 px-3.5 py-2.5 shadow-[0_5px_22px_rgba(0,0,0,0.06)] backdrop-blur-sm transition-[transform,opacity] duration-300"
            style={{ top: 105 + index * 78, opacity: active ? 1 : 0, transform: active ? "none" : "translateX(-12px)", transitionDelay: active ? `${180 + index * 45}ms` : "0ms" }}
          >
            <p className="text-xs font-semibold text-muted-2">{label}</p>
            <p className="text-[15px] font-semibold">{value}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
