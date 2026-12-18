"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/icons";
import { SETTINGS_SECTIONS } from "./settings-sections";

/** The list of settings sections beside the open one on desktop. Phones get the list as its own page (Settings home). */
export function SettingsNav() {
  const path = usePathname();
  const current = path.split("/")[3];
  if (!current) return null;
  return (
    <nav aria-label="Settings sections" className="hidden w-52 shrink-0 lg:sticky lg:top-24 lg:flex lg:flex-col lg:gap-0.5 lg:self-start">
      {SETTINGS_SECTIONS.map((s) => {
        const on = s.slug === current;
        return (
          <Link
            key={s.slug}
            href={`/console/settings/${s.slug}`}
            aria-current={on ? "page" : undefined}
            className={`flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors ${on ? "bg-plate font-semibold text-ink" : "text-ink-2 hover:bg-plate hover:text-ink"}`}
          >
            <Icon name={s.icon} size={16} className={on ? "text-ink" : "text-muted"} />
            {s.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Phones: back to the list of sections. */
export function SettingsBack() {
  return (
    <Link href="/console/settings" className="flex min-h-10 w-fit items-center gap-1.5 text-sm font-medium text-muted lg:hidden">
      <Icon name="left" size={16} /> All settings
    </Link>
  );
}
