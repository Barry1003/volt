"use client";

import { createElement, useCallback } from "react";

/** Fades its content up the first time it scrolls into view. Children with class "draw" grow in after it. */
export function Reveal({
  as = "div",
  delay = 0,
  className,
  children,
  style,
  ...rest
}: { as?: string; delay?: number; className?: string; children?: React.ReactNode } & React.HTMLAttributes<HTMLElement>) {
  const ref = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      el.dataset.reveal = "in";
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.dataset.reveal = "in";
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return createElement(
    as,
    { ...rest, ref, "data-reveal": "", className, style: { "--reveal-delay": `${delay}ms`, ...style } as React.CSSProperties },
    children,
  );
}
