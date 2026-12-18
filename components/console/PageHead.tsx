/** Console page title row: title and a one-line note on the left, the page's actions on the right. The top bar above it holds the breadcrumbs. */
export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 px-4 pt-5 lg:px-8 lg:pt-7">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="font-display text-[22px] font-bold leading-tight tracking-[-0.02em] lg:text-[28px]">{title}</h1>
        {sub && <p className="text-sm text-muted">{sub}</p>}
      </div>
      {children && <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
