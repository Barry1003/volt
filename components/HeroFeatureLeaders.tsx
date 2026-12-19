"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { HeroFeature } from "@/lib/hero-config";

type Point = { x: number; y: number };
type Line = { from: Point; to: Point };

export function HeroFeatureLeaders({ features, viewportWidth, active, activeIndex }: {
  features: HeroFeature[];
  viewportWidth: number;
  active: boolean;
  activeIndex: number;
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
          <g key={`${index}-${activeIndex}`} className="transition-opacity duration-500" opacity={active && index === activeIndex ? 1 : 0}>
            <path
              d={`M ${line.from.x} ${line.from.y} L ${line.from.x + 13} ${line.from.y} L ${line.to.x} ${line.to.y}`}
              pathLength={1}
              className={active && index === activeIndex ? "hero-leader-trace" : undefined}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.65"
              strokeWidth="1.5"
            />
            <circle cx={line.to.x} cy={line.to.y} r="12" fill="var(--color-action, #c9ff3c)" fillOpacity=".35" className={active && index === activeIndex ? "hero-target-halo" : undefined} />
            <circle cx={line.to.x} cy={line.to.y} r="6" fill="var(--color-surface, white)" stroke="currentColor" strokeWidth="1.5" />
            <circle cx={line.to.x} cy={line.to.y} r="2" fill="currentColor" />
          </g>
        ))}
      </svg>
      <ul className="absolute inset-0">
        {features.map(({ label, value }, index) => (
          <li
            key={`${label}-${index}`}
            data-active={active && index === activeIndex}
            ref={(element) => { cards.current[index] = element; }}
            className={`absolute left-12 w-fit max-w-[210px] rounded-[10px] border bg-surface/95 px-3.5 py-2.5 backdrop-blur-sm transition-[transform,opacity,border-color,box-shadow] duration-500 ${index === activeIndex ? "border-ink/30 shadow-[0_7px_26px_rgba(0,0,0,0.12)]" : "border-line shadow-[0_5px_22px_rgba(0,0,0,0.04)]"}`}
            style={{ top: 105 + index * 78, opacity: active ? index === activeIndex ? 1 : .58 : 0, transform: active ? index === activeIndex ? "translateX(4px)" : "none" : "translateX(-12px)" }}
          >
            <p className="text-xs font-semibold text-muted-2">{label}</p>
            <p className="text-[15px] font-semibold">{value}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
