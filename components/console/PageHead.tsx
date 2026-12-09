/** Console page title row. On phones it is the top bar. */
export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-ground px-4 py-3 lg:static lg:border-0 lg:px-8 lg:pb-2 lg:pt-8">
      <div className="flex min-w-0 flex-col">
        <h1 className="font-display text-[22px] font-bold tracking-[-0.02em] lg:text-[30px]">{title}</h1>
        {sub && <p className="text-[13px] font-medium text-muted lg:text-sm">{sub}</p>}
      </div>
      {children}
    </header>
  );
}
