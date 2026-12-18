"use client";

/** Opens the browser's print dialog for the page (the console chrome is hidden in print). */
export function PrintButton({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={className}>
      {children}
    </button>
  );
}
