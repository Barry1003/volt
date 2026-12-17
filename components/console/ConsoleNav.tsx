"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, IconName } from "@/components/icons";

const ITEMS: { href: string; label: string; icon: IconName; count?: "orders" | "repairs" | "lab" }[] = [
  { href: "/console", label: "Overview", icon: "grid" },
  { href: "/console/orders", label: "Orders", icon: "box", count: "orders" },
  { href: "/console/repairs", label: "Repairs", icon: "wrench", count: "repairs" },
  { href: "/console/units", label: "Units", icon: "lab", count: "lab" },
  { href: "/console/products", label: "Products", icon: "tag" },
  { href: "/console/customers", label: "Customers", icon: "user" },
  { href: "/console/promotions", label: "Promotions", icon: "star" },
  { href: "/console/settings", label: "Settings", icon: "sliders" },
];

/** Phones: four places and "More" (Products, Promotions, Settings, Customers). */
const BOTTOM = [...ITEMS.slice(0, 4), { href: "/console/more", label: "More", icon: "list" as IconName, also: ["/console/products", "/console/customers", "/console/promotions", "/console/settings"] }];

/** Sidebar links on desktop, a bottom bar on phones. Counts are new orders, booked repairs and units waiting in the lab. */
export function ConsoleNav({ counts, variant }: { counts: { orders: number; repairs: number; lab: number }; variant: "side" | "bottom" }) {
  const path = usePathname();
  const on = (href: string, also: string[] = []) => (href === "/console" ? path === href : [href, ...also].some((h) => path.startsWith(h)));

  if (variant === "side") {
    return (
      <nav aria-label="Console" className="mt-6 flex flex-col gap-0.5">
        {ITEMS.map((it) => (
          <Link
            key={it.href}
            href={it.href}
            aria-current={on(it.href) ? "page" : undefined}
            className={`flex h-10 items-center gap-3 rounded-[10px] px-3 text-sm font-semibold transition-colors duration-150 ${on(it.href) ? "bg-ink text-white" : "text-ink-2 hover:bg-ground"}`}
          >
            <Icon name={it.icon} size={17} />
            <span className="flex-1">{it.label}</span>
            {it.count && counts[it.count] > 0 && (
              <span className={`num rounded-[6px] px-1.5 text-xs font-bold ${on(it.href) ? "bg-white/15" : "bg-ink text-white"}`}>{counts[it.count]}</span>
            )}
          </Link>
        ))}
      </nav>
    );
  }

  return (
    <nav aria-label="Console" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
      {BOTTOM.map((it) => (
        <Link
          key={it.href}
          href={it.href}
          aria-current={on(it.href, "also" in it ? it.also : []) ? "page" : undefined}
          className={`relative flex h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${on(it.href, "also" in it ? it.also : []) ? "text-ink" : "text-muted-2"}`}
        >
          {on(it.href, "also" in it ? it.also : []) && <span className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-ink" />}
          <span className="relative">
            <Icon name={it.icon} size={20} />
            {"count" in it && it.count && counts[it.count] > 0 && (
              <span className="num absolute -right-2.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-[6px] bg-ink px-1 text-xs font-bold text-white">
                {counts[it.count]}
              </span>
            )}
          </span>
          {it.label}
        </Link>
      ))}
    </nav>
  );
}
