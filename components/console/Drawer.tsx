"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Icon } from "@/components/icons";

/**
 * A record's details beside the list (desktop) or over it (phone). It lives in the URL (?open=id),
 * so it can be linked to, survives a refresh, and Back closes it. Escape closes it too.
 */
export function Drawer({ title, closeHref, children, footer }: { title: string; closeHref: string; children: React.ReactNode; footer?: React.ReactNode }) {
  const router = useRouter();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && router.push(closeHref, { scroll: false });
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeHref, router]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <Link href={closeHref} scroll={false} aria-label="Close" tabIndex={-1} className="absolute inset-0 animate-fade-in bg-black/40" />
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex h-full w-full animate-slide-in-right flex-col bg-surface outline-none sm:max-w-[480px] sm:border-l sm:border-line"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
          <h2 className="truncate font-display text-lg font-semibold tracking-[-0.02em]">{title}</h2>
          <Link href={closeHref} scroll={false} aria-label="Close" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line transition-colors hover:bg-ground">
            <Icon name="x" size={16} />
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="border-t border-line px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-3">{footer}</div>}
      </div>
    </div>
  );
}
