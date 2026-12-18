import { Icon } from "@/components/icons";

/** Console page title row with breadcrumb. On phones it is the top bar. */
export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/80 backdrop-blur-sm">
      {/* breadcrumb bar — desktop only */}
      <div className="hidden items-center gap-1.5 px-6 pb-0 pt-4 text-sm lg:flex">
        <span className="text-muted">Console</span>
        <Icon name="right" size={14} className="text-faint" />
        <span className="font-medium text-ink">{title}</span>
      </div>
      {/* title row */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 lg:px-6 lg:pb-4 lg:pt-2">
        <div className="flex min-w-0 flex-col">
          <h1 className="font-display text-[22px] font-semibold tracking-[-0.02em] lg:text-2xl">{title}</h1>
          {sub && <p className="text-[13px] font-medium text-muted lg:text-sm">{sub}</p>}
        </div>
        {children}
      </div>
    </header>
  );
}
