"use client";

import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-[16px] border border-line">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      </span>
      <h1 className="font-display text-2xl font-bold tracking-[-0.02em]">
        Something went wrong
      </h1>
      <p className="max-w-sm text-[15px] font-medium text-muted">
        We hit an unexpected error. Try again, or head back to the shop.
      </p>
      <div className="mt-2 flex gap-3">
        <button onClick={reset} className="btn btn-primary px-6 py-3.5 text-sm">
          Try again
        </button>
        <Link href="/shop" className="btn btn-outline px-6 py-3.5 text-sm">
          Back to the shop
        </Link>
      </div>
    </main>
  );
}
