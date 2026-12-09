"use client";

/** Motion tokens, mirrored from globals.css for the Web Animations API. */
export const EASE_OUT = "cubic-bezier(.2,.8,.2,1)";
export const DUR = { press: 90, hover: 150, ui: 200, move: 280, scene: 420 } as const;

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The cart icon on screen right now (header, phone bar or tab bar all carry data-cart-target). */
function visibleCartTarget(): HTMLElement | null {
  const all = Array.from(document.querySelectorAll<HTMLElement>("[data-cart-target]"));
  return all.find((el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden") ?? null;
}

/**
 * Sends a copy of `from` (a product photo) on a short curve into the cart icon, then calls `done`.
 * With reduced motion, or when no cart icon is on screen, it just calls `done`.
 */
export function flyToCart(from: HTMLElement | null, done: () => void) {
  const target = visibleCartTarget();
  if (!from || !target || prefersReducedMotion() || !from.animate) {
    done();
    return;
  }
  const a = from.getBoundingClientRect();
  const c = target.getBoundingClientRect();
  const clone = from.cloneNode(true) as HTMLElement;
  clone.removeAttribute("id");
  clone.className = "fly-to-cart";
  clone.setAttribute("aria-hidden", "true");
  Object.assign(clone.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
  document.body.appendChild(clone);
  const dx = c.left + c.width / 2 - (a.left + a.width / 2);
  const dy = c.top + c.height / 2 - (a.top + a.height / 2);
  const s = Math.max(0.08, c.width / a.width);
  const flight = clone.animate(
    [
      { transform: "translate(0, 0) scale(1)", opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy - 80}px) scale(${Math.max(s, 0.5)})`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 0.2 },
    ],
    { duration: DUR.scene + 100, easing: EASE_OUT },
  );
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    clone.remove();
    target.animate([{ transform: "scale(1)" }, { transform: "scale(1.08)" }, { transform: "scale(1)" }], { duration: DUR.ui, easing: EASE_OUT });
    done();
  };
  flight.onfinish = finish;
  flight.oncancel = finish;
}
