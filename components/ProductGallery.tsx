"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, ViewTransition } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./icons";
import "./storefront.css";

/**
 * The product's photos, each shown whole: never cropped, never zoomed into one corner.
 *
 * - Several photos (front, back, sides…): drag across the photo to turn the device round through them,
 *   or use the arrows and the strip of thumbnails. Arrow keys work too.
 * - One photo: it tilts a little as it is dragged and springs back.
 * - Tap (or the Full screen tile) opens it full screen, where a tap zooms in to 2.5× and dragging moves around.
 */
export function ProductGallery({
  photos,
  alt,
  slug,
  stageRef,
  overlay,
  boxHref,
}: {
  photos: string[];
  alt: string;
  slug: string;
  /** The stage element, for the fly-to-cart animation. */
  stageRef?: React.Ref<HTMLDivElement>;
  /** Tags and buttons drawn over the stage. */
  overlay?: React.ReactNode;
  /** "In the box" link target, shown as the last tile on wide screens. */
  boxHref?: string;
}) {
  const n = photos.length;
  const multi = n > 1;
  const [i, setI] = useState(0);
  const [tilt, setTilt] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [hint, setHint] = useState(true);
  const [full, setFull] = useState(false);
  const start = useRef<{ x: number; i: number; moved: boolean; w: number } | null>(null);
  const at = Math.min(i, n - 1);
  const go = useCallback((d: number) => setI((v) => (((v + d) % n) + n) % n), [n]);

  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, i: at, moved: false, w: e.currentTarget.clientWidth };
    setDragging(true);
  };
  const move = (e: React.PointerEvent) => {
    const s = start.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 6 && !s.moved) {
      s.moved = true;
      setHint(false);
    }
    if (multi) {
      // One full sweep across the stage turns the device all the way round.
      const step = Math.max(40, s.w / n);
      setI((((s.i + Math.round(-dx / step)) % n) + n) % n);
    } else {
      setTilt(Math.max(-22, Math.min(22, dx * 0.25)));
    }
  };
  const up = () => {
    const s = start.current;
    start.current = null;
    setDragging(false);
    setTilt(0);
    if (s && !s.moved) setFull(true);
  };
  const key = (e: React.KeyboardEvent) => {
    if (multi && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
      e.preventDefault();
      go(e.key === "ArrowRight" ? 1 : -1);
      setHint(false);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setFull(true);
    }
  };

  return (
    <div className="sf-gallery flex min-w-0 flex-col">
      <div ref={stageRef} className="sf-gallery-stage relative overflow-hidden">
        <ViewTransition name={`photo-${slug}`} share="product-photo">
          <div
            className="absolute inset-0 cursor-grab touch-pan-y select-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink active:cursor-grabbing"
            style={{ perspective: 1400 }}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={() => ((start.current = null), setDragging(false), setTilt(0))}
            onKeyDown={key}
            tabIndex={0}
            role="img"
            aria-roledescription={multi ? "photo viewer" : undefined}
            aria-label={`${alt}, photo ${at + 1} of ${n}. ${multi ? "Drag or use the arrow keys to turn it round. " : ""}Press Enter to see it full screen.`}
          >
            {/* The plate colour is repeated here: photos blend (multiply) into it, so a white photo background disappears. */}
            <div
              className="absolute inset-0 bg-plate"
              style={{
                transform: `rotateY(${tilt}deg)`,
                transition: dragging ? "none" : "transform 500ms cubic-bezier(.2,.8,.2,1)",
              }}
            >
              <div aria-hidden className="absolute bottom-[5%] left-1/2 h-[5%] w-[50%] -translate-x-1/2 rounded-[50%] bg-black/15 blur-xl" />
              {/* Every photo is in the page, so turning never waits for one to load. */}
              {photos.map((src, k) => (
                <Image
                  key={src}
                  src={src}
                  alt=""
                  fill
                  loading={k === 0 ? "eager" : "lazy"}
                  draggable={false}
                  sizes="(min-width: 1024px) 60vw, 100vw"
                  className={`pointer-events-none object-contain p-[7%] mix-blend-multiply md:p-[6%] ${k === at ? "opacity-100" : "opacity-0"} ${multi && !dragging ? "transition-opacity duration-200" : ""}`}
                />
              ))}
            </div>
          </div>
        </ViewTransition>

        {overlay}

        {multi && (
          <>
            <button type="button" aria-label="Previous side" onClick={() => (go(-1), setHint(false))} className="stage-arrow left-3 md:left-5">
              <Icon name="left" size={20} />
            </button>
            <button type="button" aria-label="Next side" onClick={() => (go(1), setHint(false))} className="stage-arrow right-3 md:right-5">
              <Icon name="right" size={20} />
            </button>
          </>
        )}

        <span className="sf-gallery-hint pointer-events-none absolute bottom-3.5 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-[8px] border border-line bg-surface px-3 py-2 text-[13px] font-semibold md:bottom-5">
          {multi && hint ? (
            <>
              <Icon name="rotate" size={16} />
              Drag to turn it round · {n} sides
            </>
          ) : multi ? (
            <span className="num">
              {at + 1} / {n}
            </span>
          ) : (
            <>
              <Icon name="expand" size={16} />
              Tap to see it full screen
            </>
          )}
        </span>
      </div>

      <div className="sf-gallery-thumbs no-scrollbar flex overflow-x-auto" role="group" aria-label="Photos">
        {photos.map((src, k) => (
          <button
            key={src}
            type="button"
            onClick={() => (setI(k), setHint(false))}
            aria-label={`Photo ${k + 1} of ${n}`}
            aria-current={k === at}
            className={`relative isolate h-16 w-16 shrink-0 overflow-hidden rounded-[10px] bg-plate transition-shadow duration-150 md:h-28 md:w-auto md:flex-1 ${k === at && multi ? "ring-2 ring-ink" : "ring-1 ring-line hover:ring-black/25"}`}
          >
            <Image src={src} alt="" fill sizes="(min-width: 768px) 160px, 64px" className="object-contain p-1.5 mix-blend-multiply md:p-2.5" />
          </button>
        ))}
        <button
          type="button"
          onClick={() => setFull(true)}
          className="flex h-16 w-16 shrink-0 flex-col items-center justify-center gap-1 rounded-[10px] bg-surface text-[11px] font-semibold ring-1 ring-line hover:ring-black/25 md:h-28 md:w-auto md:flex-1 md:gap-1.5 md:text-[13px]"
        >
          <Icon name="expand" size={20} />
          Full screen
        </button>
        {boxHref && (
          <a href={boxHref} className="hidden h-28 flex-1 flex-col items-center justify-center gap-1.5 rounded-[10px] bg-surface text-[13px] font-semibold ring-1 ring-line hover:ring-black/25 md:flex">
            <Icon name="box" size={22} />
            In the box
          </a>
        )}
      </div>

      {full && <Lightbox photos={photos} alt={alt} index={at} setIndex={setI} close={() => setFull(false)} />}
    </div>
  );
}

/** Full screen, one photo at a time. Tap to zoom in where you tap; drag to look around; tap again to zoom out. */
function Lightbox({ photos, alt, index, setIndex, close }: { photos: string[]; alt: string; index: number; setIndex: (i: number) => void; close: () => void }) {
  const n = photos.length;
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; px: number; py: number; moved: boolean } | null>(null);
  const [panning, setPanning] = useState(false);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const go = useCallback(
    (d: number) => {
      setZoom(null);
      setPan({ x: 0, y: 0 });
      setIndex((((index + d) % n) + n) % n);
    },
    [index, n, setIndex],
  );

  useEffect(() => {
    const was = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      was?.focus();
    };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight" && n > 1) { e.preventDefault(); go(1); }
      if (e.key === "ArrowLeft" && n > 1) { e.preventDefault(); go(-1); }
      if (e.key === "Tab") {
        const controls = dialog.current?.querySelectorAll<HTMLButtonElement>("button:not([disabled])");
        if (!controls?.length) return;
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close, go, n]);

  const toggleZoom = (x = 50, y = 50) => {
    setPan({ x: 0, y: 0 });
    setZoom((z) => (z ? null : { x, y }));
  };

  return createPortal(
    <div ref={dialog} role="dialog" aria-modal="true" aria-label={`${alt} photos`} className="fixed inset-0 z-[70] flex animate-fade-in flex-col bg-ground">
      <div className="flex items-center justify-between gap-3 px-4 py-3 md:px-6">
        <span className="num text-sm font-semibold text-muted">
          {alt} · {index + 1} / {n}
        </span>
        <div className="flex gap-2">
          <button type="button" onClick={() => toggleZoom()} aria-label={zoom ? "Zoom out" : "Zoom in"} className="grid h-11 w-11 place-items-center rounded-[10px] border border-line bg-surface">
            <Icon name={zoom ? "zoomOut" : "zoomIn"} size={18} />
          </button>
          <button ref={closeBtn} type="button" onClick={close} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-[10px] border border-line bg-surface">
            <Icon name="x" size={18} />
          </button>
        </div>
      </div>

      <div
        className={`relative flex-1 touch-none overflow-hidden select-none ${zoom ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y, moved: false };
          setPanning(true);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const dx = e.clientX - d.x;
          const dy = e.clientY - d.y;
          if (Math.hypot(dx, dy) > 6) d.moved = true;
          if (zoom) setPan({ x: d.px + dx, y: d.py + dy });
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          setPanning(false);
          if (!d) return;
          const dx = e.clientX - d.x;
          // Not zoomed: a swipe changes photo. A tap zooms in (or out) where it landed.
          if (!zoom && d.moved && Math.abs(dx) > 50 && n > 1) return go(dx < 0 ? 1 : -1);
          if (!d.moved) {
            const r = e.currentTarget.getBoundingClientRect();
            toggleZoom(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
          }
        }}
      >
        <div
          className="absolute inset-0 bg-ground"
          style={{
            transform: zoom ? `translate(${pan.x}px, ${pan.y}px) scale(2.5)` : undefined,
            transformOrigin: zoom ? `${zoom.x}% ${zoom.y}%` : undefined,
            transition: panning ? "none" : "transform 300ms cubic-bezier(.2,.8,.2,1)",
          }}
        >
          <Image key={photos[index]} src={photos[index]} alt={`${alt}, photo ${index + 1} of ${n}`} fill sizes="100vw" loading="eager" draggable={false} className="pointer-events-none object-contain p-4 mix-blend-multiply md:p-10" />
        </div>
        {n > 1 && (
          <>
            <button type="button" aria-label="Previous photo" onPointerDown={(e) => e.stopPropagation()} onClick={() => go(-1)} className="stage-arrow left-3 md:left-6">
              <Icon name="left" size={20} />
            </button>
            <button type="button" aria-label="Next photo" onPointerDown={(e) => e.stopPropagation()} onClick={() => go(1)} className="stage-arrow right-3 md:right-6">
              <Icon name="right" size={20} />
            </button>
          </>
        )}
      </div>

      {n > 1 && (
        <div className="no-scrollbar flex justify-center gap-2 overflow-x-auto px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3">
          {photos.map((src, k) => (
            <button
              key={src}
              type="button"
              onClick={() => go(k - index)}
              aria-label={`Photo ${k + 1}`}
              aria-current={k === index}
              className={`relative isolate h-14 w-14 shrink-0 overflow-hidden rounded-[8px] bg-plate ${k === index ? "ring-2 ring-ink" : "ring-1 ring-line"}`}
            >
              <Image src={src} alt="" fill sizes="56px" className="object-contain p-1 mix-blend-multiply" />
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body,
  );
}
