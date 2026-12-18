import Link from "next/link";
import { Drawer } from "@/components/console/Drawer";
import { PageHead } from "@/components/console/PageHead";
import { staffState } from "@/lib/staff";
import { StatusButtons } from "@/components/console/StatusButtons";
import { StatusTag } from "@/components/console/StatusTag";
import { slotMinutes } from "@/lib/console-format";
import { ConsoleRepair, getRepairWithEvents, listRepairs } from "@/lib/console-data";
import { naira } from "@/lib/data";
import { dayKeyLabel, lagosDayKey, lagosWhen } from "@/lib/lagos";
import { nextRepairStatus, REPAIR_FLOW, repairAction, repairIsOpen, repairLabel } from "@/lib/status";

const BOARD = REPAIR_FLOW.filter((s) => s !== "collected");

export default async function ConsoleRepairs({ searchParams }: { searchParams: Promise<{ status?: string; open?: string }> }) {
  // Pages render alongside the layout, so each one checks for itself (the layout shows the lock screen).
  if ((await staffState()).state !== "staff") return null;
  const sp = await searchParams;
  const [all, opened] = await Promise.all([listRepairs(), sp.open ? getRepairWithEvents(sp.open) : null]);
  const today = lagosDayKey();
  const sorted = [...all].sort((a, b) => a.day.localeCompare(b.day) || slotMinutes(a.slot) - slotMinutes(b.slot));
  const by = (s: string) => sorted.filter((r) => r.status === s);
  const phoneTab = (REPAIR_FLOW as readonly string[]).includes(sp.status ?? "") ? sp.status! : "booked";
  const keep = (extra: Record<string, string>) => `/console/repairs?${new URLSearchParams({ ...(sp.status ? { status: sp.status } : {}), ...extra })}`;
  const closeHref = sp.status ? `/console/repairs?status=${sp.status}` : "/console/repairs";

  const card = (r: ConsoleRepair) => (
    <Link
      key={r.id}
      href={keep({ open: r.id })}
      scroll={false}
      className={`card flex flex-col gap-1 px-3.5 py-3 text-sm transition-colors hover:border-ink/20 ${sp.open === r.id ? "border-ink" : ""}`}
    >
      <span className="flex items-center justify-between gap-2">
        <span className={`num text-[13px] font-bold ${r.day === today ? "" : "text-muted-2"}`}>
          {r.day === today ? "Today" : dayKeyLabel(r.day)}, {r.slot}
        </span>
        {r.method === "pickup" && <span className="tag border border-line text-ink-2">Pickup</span>}
      </span>
      <span className="font-bold leading-snug">{r.device}</span>
      <span className="text-[13px] text-ink-2">{r.problem}</span>
      <span className="flex items-center justify-between text-[13px] text-muted">
        <span className="truncate">{r.name}</span>
        <span className="num shrink-0">{r.price ? naira(r.price) : "Quote"}</span>
      </span>
    </Link>
  );

  return (
    <>
      <PageHead title="Repairs" sub="From booked to collected" />

      {/* desktop board */}
      <main className="hidden gap-3 overflow-x-auto px-6 py-5 lg:flex">
        {BOARD.map((s) => {
          const list = by(s);
          return (
            <section key={s} className="flex w-[220px] shrink-0 flex-col gap-2.5 xl:w-auto xl:flex-1" aria-label={repairLabel(s)}>
              <h2 className="flex items-center justify-between px-1 text-xs font-semibold">
                {repairLabel(s)}
                <span className="num text-muted">{list.length}</span>
              </h2>
              {list.length ? list.map(card) : <p className="rounded-xl border border-dashed border-line px-3 py-6 text-center text-xs text-muted">None</p>}
            </section>
          );
        })}
      </main>

      {/* phone: one status at a time */}
      <div className="lg:hidden">
        <nav aria-label="Repair status" className="mt-4 flex gap-1.5 overflow-x-auto border-b border-line px-4 pb-3">
          {REPAIR_FLOW.map((s) => (
            <Link
              key={s}
              href={`/console/repairs?status=${s}`}
              aria-current={s === phoneTab ? "page" : undefined}
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-3 text-[13px] font-medium transition-colors ${s === phoneTab ? "border-ink bg-ink text-on-ink" : "border-line bg-surface text-muted hover:border-ink/20 hover:text-ink"}`}
            >
              {repairLabel(s)}
              <span className={`num text-xs ${s === phoneTab ? "text-on-ink/70" : "text-muted-2"}`}>{by(s).length}</span>
            </Link>
          ))}
        </nav>
        <main className="flex flex-col gap-2.5 px-4 py-4">
          {by(phoneTab).length ? by(phoneTab).map(card) : <p className="card px-6 py-14 text-center text-sm text-muted">No repairs here right now.</p>}
        </main>
      </div>

      {opened && <RepairDrawer data={opened} closeHref={closeHref} />}
    </>
  );
}

function RepairDrawer({ data: { repair: r, events }, closeHref }: { data: NonNullable<Awaited<ReturnType<typeof getRepairWithEvents>>>; closeHref: string }) {
  const next = nextRepairStatus(r.status);
  const steps = [
    ...(next ? [{ to: next, label: repairAction(next), primary: true }] : []),
    ...(repairIsOpen(r.status) && r.status !== "ready" ? [{ to: "cancelled", label: "Cancel" }] : []),
  ];
  const history = [{ status: "booked", note: null as string | null, at: r.bookedAt, by: null as string | null }, ...events];
  return (
    <Drawer title={`${r.device} · ${r.problem}`} closeHref={closeHref} footer={steps.length ? <StatusButtons kind="repair" id={r.id} from={r.status} steps={steps} /> : undefined}>
      <div className="flex flex-col gap-5 text-sm">
        <div className="flex items-center justify-between">
          <StatusTag kind="repair" status={r.status} />
          <span className="font-mono text-[13px] text-muted">{r.id}</span>
        </div>
        <dl className="flex flex-col gap-1.5">
          <Row k="Slot" v={`${dayKeyLabel(r.day)}, ${r.slot}`} />
          <Row k="Ready by" v={r.ready || "After diagnosis"} />
          <Row k="Quoted" v={r.price ? naira(r.price) : "After diagnosis"} />
          <Row k="Drop-off" v={r.method === "pickup" ? "We pick it up" : "Walk in"} />
        </dl>
        <section className="flex flex-col gap-1">
          <h3 className="text-xs font-semibold text-muted">Customer</h3>
          <p className="font-bold">{r.name}</p>
          <a href={`tel:${r.phone.replace(/\s/g, "")}`} className="num w-fit font-semibold underline decoration-line underline-offset-4">
            {r.phone}
          </a>
          {r.address && <p className="text-ink-2">{r.address}</p>}
        </section>
        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold text-muted">History</h3>
          <ol className="flex flex-col">
            {history.map((e, k) => (
              <li key={k} className="flex gap-3">
                <span className="flex flex-col items-center">
                  <span className={`mt-1 h-2.5 w-2.5 rounded-full ${k === history.length - 1 ? "bg-ink" : "border border-ink/30"}`} />
                  {k < history.length - 1 && <span className="w-px flex-1 bg-ink/15" />}
                </span>
                <span className="flex flex-col pb-3">
                  <span className="font-semibold">{repairLabel(e.status)}</span>
                  <span className="text-[13px] text-muted">
                    {lagosWhen(e.at)}
                    {e.by ? ` · ${e.by}` : k === 0 ? " · booked online" : ""}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </Drawer>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{k}</dt>
      <dd className="num text-right font-semibold">{v}</dd>
    </div>
  );
}
