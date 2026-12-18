import { Icon, type IconName } from "@/components/icons";

/** A square tile holding one icon, beside a card or page title. */
export function IconTile({ name, size = "md" }: { name: IconName; size?: "md" | "lg" }) {
  const box = size === "lg" ? "h-12 w-12 rounded-xl" : "h-9 w-9 rounded-lg";
  return (
    <span className={`flex shrink-0 items-center justify-center border border-line bg-surface text-muted ${box}`} aria-hidden="true">
      <Icon name={name} size={size === "lg" ? 20 : 17} />
    </span>
  );
}

/** Card title row: icon tile, title and a note, with actions on the right. */
export function CardHead({ icon, title, sub, children }: { icon?: IconName; title: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      {icon && <IconTile name={icon} />}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h2 className="text-base font-semibold leading-snug">{title}</h2>
        {sub && <span className="text-[13px] text-muted">{sub}</span>}
      </div>
      {children}
    </div>
  );
}

/** Initials in a round grey disc, standing in for a customer photo. */
export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join("") || "?";
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full bg-plate font-semibold text-ink-2"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

/** The ⋯ button with a small menu of links under it. Works without JavaScript (a details element). */
export function MoreMenu({ label, items }: { label: string; items: { href: string; label: string; download?: boolean }[] }) {
  return (
    <details className="group relative">
      <summary
        className="flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-md text-muted transition-colors hover:bg-ground hover:text-ink [&::-webkit-details-marker]:hidden"
        aria-label={label}
      >
        <Icon name="dots" size={18} />
      </summary>
      <div className="absolute right-0 top-9 z-20 flex min-w-44 flex-col rounded-lg border border-line bg-surface p-1 shadow-lg">
        {items.map((i) => (
          <a key={i.href} href={i.href} download={i.download || undefined} className="rounded-md px-2.5 py-1.5 text-sm transition-colors hover:bg-ground">
            {i.label}
          </a>
        ))}
      </div>
    </details>
  );
}

/** "+12.5% (₦40,000)" in green or red. */
export function Diff({ now, before, format = (n: number) => String(n), invert = false }: { now: number; before: number; format?: (n: number) => string; invert?: boolean }) {
  const d = now - before;
  const pct = before > 0 ? (d / before) * 100 : null;
  const good = invert ? d <= 0 : d >= 0;
  const sign = d >= 0 ? "+" : "−";
  return (
    <span className={`num font-medium ${d === 0 ? "text-muted" : good ? "text-success" : "text-danger"}`}>
      {pct != null ? `${sign}${Math.abs(pct).toFixed(1)}%` : d === 0 ? "No change" : "New"}
      {d !== 0 && ` (${sign}${format(Math.abs(d))})`}
    </span>
  );
}

/** Naira in short form for chart axes and totals: ₦3.8m, ₦450k. */
export function compactNaira(n: number) {
  if (n >= 1_000_000) return `₦${+(n / 1_000_000).toFixed(n >= 10_000_000 ? 1 : 2)}m`;
  if (n >= 1_000) return `₦${+(n / 1_000).toFixed(0)}k`;
  return `₦${Math.round(n)}`;
}

/** An axis top made of four round steps (1, 2, 2.5 or 5 times a power of ten) that clears the highest value. */
export function niceMax(n: number) {
  const raw = Math.max(n, 1) / 4;
  const p = 10 ** Math.floor(Math.log10(raw));
  return ([1, 2, 2.5, 5, 10].find((m) => m * p >= raw) ?? 10) * p * 4;
}
