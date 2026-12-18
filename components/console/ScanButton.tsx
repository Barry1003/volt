"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/icons";

/** The browser's barcode reader (Chrome on Android and desktop). Not in TypeScript's DOM types yet. */
type Detector = { detect: (src: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
type DetectorClass = new (o: { formats: string[] }) => Detector;
const DetectorCtor = () => (typeof window !== "undefined" ? (window as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector : undefined);

const FORMATS = ["code_128", "code_39", "ean_13", "upc_a", "qr_code", "data_matrix"];

/**
 * A camera button that reads the barcode on a box or label and hands back the first value `accept` takes.
 * Shown only where the browser can read barcodes and has a camera; elsewhere the box is typed as before.
 */
export function ScanButton({ label, accept, onScan }: { label: string; accept: (raw: string) => string | null; onScan: (value: string) => void }) {
  const supported = useSyncExternalStore(
    () => () => {},
    () => !!DetectorCtor() && !!navigator.mediaDevices?.getUserMedia,
    () => false,
  );
  const [open, setOpen] = useState(false);
  if (!supported) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={label} title={label} className="btn btn-outline min-h-12 shrink-0 gap-1.5 px-3.5 text-sm">
        <Icon name="search" size={16} />
        Scan
      </button>
      {open && (
        <Scanner
          accept={accept}
          onClose={() => setOpen(false)}
          onScan={(v) => {
            setOpen(false);
            onScan(v);
          }}
        />
      )}
    </>
  );
}

function Scanner({ accept, onScan, onClose }: { accept: (raw: string) => string | null; onScan: (v: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [problem, setProblem] = useState("");
  const [seen, setSeen] = useState("");
  // The latest callbacks, so a re-render of the form doesn't restart the camera.
  const cb = useRef({ accept, onScan, onClose });
  useEffect(() => {
    cb.current = { accept, onScan, onClose };
  });

  useEffect(() => {
    let stream: MediaStream | null = null;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const Ctor = DetectorCtor()!;
    const detector = new Ctor({ formats: FORMATS });

    const tick = async () => {
      if (stopped || !video.current) return;
      try {
        const codes = await detector.detect(video.current);
        for (const c of codes) {
          const ok = cb.current.accept(c.rawValue);
          if (ok) return cb.current.onScan(ok);
        }
        if (codes[0]) setSeen(codes[0].rawValue);
      } catch {
        // a frame that isn't ready yet: try the next one
      }
      timer = setTimeout(tick, 180);
    };

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then((s) => {
        if (stopped) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (video.current) {
          video.current.srcObject = s;
          video.current.play().then(tick, tick);
        }
      })
      .catch(() => setProblem("The camera couldn’t be opened. Allow camera access for this site, or type the number instead."));

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        cb.current.onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
      window.removeEventListener("keydown", onKey, true);
    };
  }, []);

  return (
    <div role="dialog" aria-modal="true" aria-label="Scan a barcode" className="fixed inset-0 z-[60] flex flex-col bg-black text-white">
      <div className="flex items-center justify-between px-5 py-3">
        <span className="font-display text-lg font-semibold">Scan the barcode</span>
        <button type="button" onClick={onClose} aria-label="Close the scanner" className="grid h-11 w-11 place-items-center rounded-[10px] border border-white/25">
          <Icon name="x" size={18} />
        </button>
      </div>
      <div className="relative flex-1 overflow-hidden">
        <video ref={video} muted playsInline className="absolute inset-0 h-full w-full object-cover" />
        <div aria-hidden className="absolute inset-x-8 top-1/2 h-28 -translate-y-1/2 rounded-[16px] border-2 border-white/80 shadow-[0_0_0_9999px_rgb(0_0_0/0.45)]" />
      </div>
      <p className="px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-4 text-center text-sm text-white/80" aria-live="polite">
        {problem || (seen ? `Read “${seen.slice(0, 24)}”, which isn’t an IMEI or serial. Try the other barcode.` : "Hold the IMEI or serial barcode inside the frame.")}
      </p>
    </div>
  );
}
