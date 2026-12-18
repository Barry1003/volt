"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, IconName } from "@/components/icons";

export type NavCounts = { orders: number; repairs: number; lab: number; complaints: number };
type Item = { href: string; label: string; icon: IconName; count?: keyof NavCounts };

export const NAV_GROUPS: { label: string; items: Item[] }[] = [
  {
    label: "Today",
    items: [
      { href: "/console", label: "Overview", icon: "grid" },
      { href: "/console/orders", label: "Orders", icon: "box", count: "orders" },
      { href: "/console/repairs", label: "Repairs", icon: "wrench", count: "repairs" },
      { href: "/console/complaints", label: "Complaints", icon: "chat", count: "complaints" },
    ],
  },
  {
    label: "Stock",
    items: [
      { href: "/console/products", label: "Products", icon: "tag" },
      { href: "/console/units", label: "Units", icon: "lab", count: "lab" },
      { href: "/console/promotions", label: "Promotions", icon: "star" },
    ],
  },
  {
    label: "Shop",
    items: [
      { href: "/console/customers", label: "Customers", icon: "user" },
      { href: "/console/settings", label: "Settings", icon: "sliders" },
    ],
  },
];
export const NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

const nav = (href: string) => NAV_ITEMS.find((i) => i.href === href)!;
/** Phones: four places and "More" (Units, Products, Promotions, Settings, Customers). */
const BOTTOM: (Item & { also?: string[] })[] = [
  nav("/console"),
  nav("/console/orders"),
  nav("/console/repairs"),
  nav("/console/complaints"),
  { href: "/console/more", label: "More", icon: "list", also: ["/console/units", "/console/products", "/console/customers", "/console/promotions", "/console/settings"] },
];

/** Sidebar links on desktop (grouped, or icons only when folded), a bottom bar on phones. Counts are new orders, booked repairs, units waiting in the lab and unread complaints. */
export function ConsoleNav({ counts, variant, collapsed = false }: { counts: NavCounts; variant: "side" | "bottom"; collapsed?: boolean }) {
  const path = usePathname();
  const on = (href: string, also: string[] = []) => (href === "/console" ? path === href : [href, ...also].some((h) => path.startsWith(h)));

  if (variant === "side") {
    return (
      <nav aria-label="Console" className="flex flex-col gap-4">
        {NAV_GROUPS.map((g) => (
          <div key={g.label} className="flex flex-col gap-0.5">
            {collapsed ? (
              <span className="mx-auto my-1.5 h-px w-6 bg-line" aria-hidden="true" />
            ) : (
              <span className="flex h-8 items-center px-2 text-xs font-medium text-muted">{g.label}</span>
            )}
            {g.items.map((it) => {
              const active = on(it.href);
              const n = it.count ? counts[it.count] : 0;
              return (
                <Link
                  key={it.href}
                  href={it.href}
                  aria-current={active ? "page" : undefined}
                  title={collapsed ? `${it.label}${n ? ` (${n})` : ""}` : undefined}
                  className={`relative flex h-9 items-center gap-2.5 rounded-md text-sm transition-colors duration-100 ${collapsed ? "justify-center" : "px-2"} ${active ? "bg-plate font-semibold text-ink" : "text-ink-2 hover:bg-plate hover:text-ink"}`}
                >
                  <Icon name={it.icon} size={17} strokeWidth={active ? 2 : 1.8} className={active ? "" : "text-muted"} />
                  {!collapsed && <span className="flex-1 truncate">{it.label}</span>}
                  {n > 0 &&
                    (collapsed ? (
                      <span className="absolute right-2 top-1.5 h-2 w-2 rounded-full bg-ink" aria-hidden="true" />
                    ) : (
                      <span className="num min-w-5 rounded-md bg-ground px-1.5 py-0.5 text-center text-xs font-semibold text-ink-2 ring-1 ring-line ring-inset">{n}</span>
                    ))}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    );
  }

  return (
    <nav aria-label="Console" className="print:hidden fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
      {BOTTOM.map((it) => {
        const active = on(it.href, it.also);
        const n = it.count ? counts[it.count] : 0;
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
              {n > 0 && (
                <span className="num absolute -right-2.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-md bg-ink px-1 text-xs font-bold text-on-ink">{n}</span>
              )}
            </span>
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
