"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Icon, IconName } from "@/components/icons";
import { ConsoleNav, NAV_GROUPS, NAV_ITEMS, type NavCounts } from "./ConsoleNav";
import { KeyboardShortcuts } from "./KeyboardShortcuts";
import { SETTINGS_SECTIONS, settingsSection } from "./settings-sections";

export type ConsoleTheme = "light" | "dark" | "system";

const ThemeContext = createContext<{ theme: ConsoleTheme; pick: (t: ConsoleTheme) => void }>({ theme: "dark", pick: () => {} });
/** The console's theme and a way to change it, for Settings > Appearance. */
export const useConsoleTheme = () => useContext(ThemeContext);

const YEAR = 60 * 60 * 24 * 365;
const remember = (name: string, value: string) => {
  document.cookie = `${name}=${value}; path=/; max-age=${YEAR}; samesite=lax`;
};

/**
 * The console's frame: a sidebar that folds to an icon rail (Ctrl/⌘ B), a top bar with breadcrumbs,
 * search (Ctrl/⌘ K), new-order bell and theme menu, and the phone bottom bar. Theme and fold are kept in cookies,
 * so the server renders the right look on the first paint.
 */
export function ConsoleShell({
  children,
  counts,
  user,
  theme: initialTheme,
  collapsed: initialCollapsed,
}: {
  children: React.ReactNode;
  counts: NavCounts;
  user: { name: string; phone: string };
  theme: ConsoleTheme;
  collapsed: boolean;
}) {
  const [theme, setTheme] = useState<ConsoleTheme>(initialTheme);
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [search, setSearch] = useState(false);

  const fold = useCallback(() => {
    setCollapsed((c) => {
      remember("console-sidebar", c ? "open" : "folded");
      return !c;
    });
  }, []);
  const pickTheme = (t: ConsoleTheme) => {
    setTheme(t);
    remember("console-theme", t);
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      if (e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch((s) => !s);
      } else if (e.key.toLowerCase() === "b") {
        e.preventDefault();
        fold();
      }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [fold]);

  return (
    <div className="console flex min-h-screen" data-theme={theme}>
      <aside
        className={`print:hidden sticky top-0 hidden h-screen shrink-0 flex-col border-r border-line bg-soft transition-[width] duration-200 ease-linear lg:flex ${collapsed ? "w-[60px]" : "w-64"}`}
      >
        <div className={`flex h-16 shrink-0 items-center gap-2.5 ${collapsed ? "justify-center px-2" : "px-4"}`}>
          <Link href="/console" className="flex min-w-0 items-center gap-2.5" aria-label="volt. console home">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] bg-action text-on-action">
              <Icon name="bolt" size={16} />
            </span>
            {!collapsed && (
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="font-display text-[17px] font-bold tracking-[-0.03em]">volt.</span>
                <span className="truncate text-xs text-muted">Shop console</span>
              </span>
            )}
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-2 pb-3">
          <ConsoleNav counts={counts} variant="side" collapsed={collapsed} />
        </div>
        <div className={`shrink-0 border-t border-line p-2`}>
          <Link
            href="/"
            title={collapsed ? "Back to the shop" : undefined}
            className={`flex items-center gap-2.5 rounded-lg p-2 transition-colors hover:bg-plate ${collapsed ? "justify-center" : ""}`}
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-ink text-xs font-bold text-on-ink">
              {(user.name || "S").charAt(0).toUpperCase()}
            </span>
            {!collapsed && (
              <>
                <span className="flex min-w-0 flex-1 flex-col leading-tight">
                  <span className="truncate text-sm font-semibold">{user.name || "Staff"}</span>
                  <span className="truncate text-xs text-muted">Back to the shop</span>
                </span>
                <Icon name="logout" size={16} className="shrink-0 text-muted" />
              </>
            )}
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        <TopBar newOrders={counts.orders} theme={theme} onTheme={pickTheme} onFold={fold} onSearch={() => setSearch(true)} />
        <ThemeContext.Provider value={{ theme, pick: pickTheme }}>{children}</ThemeContext.Provider>
      </div>

      <ConsoleNav counts={counts} variant="bottom" />
      <KeyboardShortcuts />
      {search && <CommandMenu onClose={() => setSearch(false)} />}
    </div>
  );
}

const CRUMBS: Record<string, string> = { new: "New product" };

function TopBar({
  newOrders,
  theme,
  onTheme,
  onFold,
  onSearch,
}: {
  newOrders: number;
  theme: ConsoleTheme;
  onTheme: (t: ConsoleTheme) => void;
  onFold: () => void;
  onSearch: () => void;
}) {
  const path = usePathname();
  const parts = path.split("/").filter(Boolean).slice(1);
  const section = NAV_ITEMS.find((i) => i.href === `/console/${parts[0] ?? ""}`) ?? NAV_ITEMS[0];
  const sub = !parts[1]
    ? null
    : parts[0] === "settings"
      ? (settingsSection(parts[1])?.label ?? null)
      : CRUMBS[parts[1]] ?? (parts[0] === "orders" ? decodeURIComponent(parts[1]) : parts[2] === "edit" ? "Edit product" : "Product details");

  return (
    <header className="print:hidden sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-line bg-page/90 px-4 backdrop-blur-sm lg:h-16 lg:px-6">
      <Link href="/console" className="grid h-8 w-8 place-items-center rounded-[9px] bg-action text-on-action lg:hidden" aria-label="Console home">
        <Icon name="bolt" size={16} />
      </Link>
      <button type="button" onClick={onFold} aria-label="Fold the sidebar" title="Fold the sidebar (Ctrl B)" className="hidden h-8 w-8 place-items-center rounded-md text-muted transition-colors hover:bg-plate hover:text-ink lg:grid">
        <Icon name="panel" size={16} />
      </button>
      <span className="mx-1 hidden h-4 w-px bg-line lg:block" />
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
        <Link href="/console" className="hidden text-muted transition-colors hover:text-ink sm:inline">
          Console
        </Link>
        <Icon name="right" size={14} className="hidden shrink-0 text-faint sm:block" />
        {sub ? (
          <>
            <Link href={section.href} className="truncate text-muted transition-colors hover:text-ink">
              {section.label}
            </Link>
            <Icon name="right" size={14} className="shrink-0 text-faint" />
            <span className="truncate font-medium">{sub}</span>
          </>
        ) : (
          <span className="truncate font-medium">{section.label}</span>
        )}
      </nav>

      <div className="ml-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={onSearch}
          className="hidden h-9 w-64 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm text-muted shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-colors hover:bg-ground md:flex"
        >
          <Icon name="search" size={15} />
          <span className="flex-1 text-left">Search or jump to…</span>
          <kbd className="rounded border border-line bg-ground px-1.5 py-1 text-muted">Ctrl K</kbd>
        </button>
        <button type="button" onClick={onSearch} aria-label="Search" className="grid h-9 w-9 place-items-center rounded-md text-muted transition-colors hover:bg-plate hover:text-ink md:hidden">
          <Icon name="search" size={17} />
        </button>
        <Link
          href="/console/orders"
          aria-label={newOrders ? `${newOrders} new ${newOrders === 1 ? "order" : "orders"}` : "Orders"}
          className="relative grid h-9 w-9 place-items-center rounded-md text-muted transition-colors hover:bg-plate hover:text-ink"
        >
          <Icon name="bell" size={17} />
          {newOrders > 0 && (
            <span className="num absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold leading-none text-white">
              {newOrders > 9 ? "9+" : newOrders}
            </span>
          )}
        </Link>
        <ThemeMenu theme={theme} onTheme={onTheme} />
      </div>
    </header>
  );
}

const THEMES: { id: ConsoleTheme; label: string; icon: IconName }[] = [
  { id: "light", label: "Light", icon: "sun" },
  { id: "dark", label: "Dark", icon: "moon" },
  { id: "system", label: "System", icon: "monitor" },
];

function ThemeMenu({ theme, onTheme }: { theme: ConsoleTheme; onTheme: (t: ConsoleTheme) => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", close);
    };
  }, [open]);
  const current = THEMES.find((t) => t.id === theme)!;
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Theme: ${current.label}`}
        className="grid h-9 w-9 place-items-center rounded-md text-muted transition-colors hover:bg-plate hover:text-ink"
      >
        <Icon name={current.icon} size={17} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-11 z-50 w-36 animate-fade-in rounded-lg border border-line bg-surface p-1 shadow-lg">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              role="menuitemradio"
              aria-checked={t.id === theme}
              onClick={() => {
                onTheme(t.id);
                setOpen(false);
              }}
              className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-sm transition-colors hover:bg-plate"
            >
              <Icon name={t.icon} size={15} className="text-muted" />
              <span className="flex-1 text-left">{t.label}</span>
              {t.id === theme && <Icon name="check" size={14} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

type Command = { label: string; hint: string; href: string; icon: IconName };

/** Order numbers look like VLT-7KQ2MX; the prefix can be left off. */
const ORDER_ID = /^(vlt-?)?([a-z0-9]{6})$/i;

/** Ctrl/⌘ K: jump to a page, start a common task, or open an order by its number. */
function CommandMenu({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);

  const all = useMemo<Command[]>(
    () => [
      ...NAV_GROUPS.flatMap((g) => g.items.map((i) => ({ label: i.label, hint: g.label, href: i.href, icon: i.icon }))),
      { label: "New product", hint: "Action", href: "/console/products/new", icon: "plus" },
      { label: "Add a unit", hint: "Action", href: "/console/units", icon: "lab" },
      { label: "New promo code", hint: "Action", href: "/console/promotions", icon: "star" },
      ...SETTINGS_SECTIONS.map((x) => ({ label: `${x.label} settings`, hint: "Settings", href: `/console/settings/${x.slug}`, icon: x.icon })),
    ],
    [],
  );
  const term = q.trim();
  const list = useMemo(() => {
    const hits = all.filter((c) => c.label.toLowerCase().includes(term.toLowerCase()));
    const m = term.match(ORDER_ID);
    if (m && /\d/.test(m[2])) {
      const id = `VLT-${m[2].toUpperCase()}`;
      hits.unshift({ label: `Open order ${id}`, hint: "Order", href: `/console/orders?open=${id}`, icon: "box" });
    }
    return hits;
  }, [all, term]);
  const pick = Math.min(at, Math.max(list.length - 1, 0));

  const go = (c?: Command) => {
    if (!c) return;
    onClose();
    router.push(c.href);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Search">
      <button type="button" aria-label="Close" tabIndex={-1} onClick={onClose} className="absolute inset-0 animate-fade-in bg-black/40" />
      <div className="relative w-full max-w-lg animate-fade-in overflow-hidden rounded-xl border border-line bg-surface shadow-2xl">
        <div className="flex items-center gap-2 border-b border-line px-3">
          <Icon name="search" size={16} className="text-muted" />
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setAt(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setAt((pick + 1) % Math.max(list.length, 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setAt((pick - 1 + list.length) % Math.max(list.length, 1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                go(list[pick]);
              } else if (e.key === "Escape") onClose();
            }}
            placeholder="Search pages, or type an order number"
            className="h-12 flex-1 bg-transparent text-[15px] outline-none placeholder:text-faint"
          />
          <kbd className="rounded border border-line bg-ground px-1.5 py-1 text-muted">Esc</kbd>
        </div>
        <ul className="max-h-80 overflow-y-auto p-1.5" role="listbox">
          {list.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted">Nothing matches “{term}”.</li>}
          {list.map((c, k) => (
            <li key={c.href + c.label} role="option" aria-selected={k === pick}>
              <button
                type="button"
                onMouseEnter={() => setAt(k)}
                onClick={() => go(c)}
                className={`flex h-10 w-full items-center gap-3 rounded-md px-2.5 text-sm ${k === pick ? "bg-plate" : ""}`}
              >
                <Icon name={c.icon} size={16} className="text-muted" />
                <span className="flex-1 text-left font-medium">{c.label}</span>
                <span className="text-xs text-muted">{c.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
