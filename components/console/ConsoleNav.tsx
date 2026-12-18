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
      <nav aria-label="Console" className="mt-4 flex flex-col gap-0.5">
        {ITEMS.map((it) => {
          const active = on(it.href);
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={active ? "page" : undefined}
              className={`flex h-9 items-center gap-3 rounded-lg px-3 text-sm transition-colors duration-100 ${active ? "bg-plate font-semibold text-ink" : "font-medium text-muted hover:bg-plate/50 hover:text-ink"}`}
            >
              <Icon name={it.icon} size={18} strokeWidth={active ? 2 : 1.8} />
              <span className="flex-1">{it.label}</span>
              {it.count && counts[it.count] > 0 && (
                <span className={`num min-w-[20px] rounded-md px-1.5 text-center text-xs font-semibold ${active ? "bg-ink text-white" : "bg-ink/8 text-muted"}`}>
                  {counts[it.count]}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label="Console" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
      {BOTTOM.map((it) => {
        const active = on(it.href, "also" in it ? it.also : []);
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={`relative flex h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${active ? "text-ink" : "text-muted"}`}
          >
            {active && <span className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-ink" />}
            <span className="relative">
              <Icon name={it.icon} size={20} />
              {"count" in it && it.count && counts[it.count] > 0 && (
                <span className="num absolute -right-2.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-md bg-ink px-1 text-xs font-bold text-white">
                  {counts[it.count]}
                </span>
              )}
            </span>
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
