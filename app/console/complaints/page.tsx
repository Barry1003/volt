import Link from "next/link";
import { Drawer } from "@/components/console/Drawer";
import { PageHead } from "@/components/console/PageHead";
import { ComplaintReply, MarkRead } from "@/components/console/ComplaintReply";
import { Avatar } from "@/components/console/ui";
import { Icon } from "@/components/icons";
import { complaintCounts, getComplaint, listComplaints } from "@/lib/console-data";
import { complaintStatusLabel, complaintSubject, topicLabel } from "@/lib/complaints";
import { lagosWhen } from "@/lib/lagos";
import { staffState } from "@/lib/staff";
import { localPhone } from "@/lib/validate";
import { whatsappEnabled, whatsappInbound } from "@/lib/whatsapp";

const TABS = [
  { id: "open", label: "Needs a reply" },
  { id: "waiting", label: "Replied" },
  { id: "resolved", label: "Resolved" },
  { id: "all", label: "All" },
] as const;

const VIA: Record<string, string> = { whatsapp: "WhatsApp", web: "Help form", wa_link: "Sent from your WhatsApp", saved: "Saved only" };
const TICKS: Record<string, string> = { sent: "Sent", delivered: "Delivered", read: "Read", failed: "Not delivered" };

export default async function ConsoleComplaints({ searchParams }: { searchParams: Promise<{ status?: string; open?: string }> }) {
  if ((await staffState()).state !== "staff") return null;
  const sp = await searchParams;
  const tab = TABS.some((t) => t.id === sp.status) ? sp.status! : "open";
  const [counts, rows, opened] = await Promise.all([complaintCounts(), listComplaints(tab === "all" ? null : tab), sp.open ? getComplaint(sp.open) : null]);
  const count = (t: string) => (t === "all" ? counts.open + counts.waiting + counts.resolved : counts[t as "open"]);
  const here = (extra: Record<string, string> = {}) => {
    const q = new URLSearchParams({ ...(tab === "open" ? {} : { status: tab }), ...extra }).toString();
    return `/console/complaints${q ? `?${q}` : ""}`;
  };

  return (
    <>
      <PageHead title="Complaints" sub={whatsappInbound ? "From the help form and WhatsApp, newest first" : "From the shop's help form, newest first"} />
      {!whatsappEnabled && (
        <p className="mx-4 mt-4 flex items-start gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-[13px] text-ink-2 lg:mx-8">
          <Icon name="chat" size={16} className="mt-0.5 shrink-0 text-muted" />
          <span>
            WhatsApp isn&apos;t connected yet, so replies open your own WhatsApp with the message typed in.{" "}
            <Link href="/console/settings/whatsapp" className="font-semibold underline decoration-line underline-offset-4">
              Set it up
            </Link>
          </span>
        </p>
      )}
      <nav aria-label="Complaint status" className="no-scrollbar mt-4 flex gap-1.5 overflow-x-auto px-4 lg:px-8">
        {TABS.map((t) => {
          const on = t.id === tab;
          return (
            <Link
              key={t.id}
              href={t.id === "open" ? "/console/complaints" : `/console/complaints?status=${t.id}`}
              aria-current={on ? "page" : undefined}
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-3 text-[13px] font-medium transition-colors ${on ? "border-ink bg-ink text-on-ink" : "border-line bg-surface text-muted hover:border-ink/20 hover:text-ink"}`}
            >
              {t.label}
              <span className={`num text-xs ${on ? "text-on-ink/60" : "text-faint"}`}>{count(t.id)}</span>
            </Link>
          );
        })}
      </nav>

      <main className="px-4 py-4 lg:px-8 lg:py-6">
        {rows.length === 0 ? (
          <p className="card px-6 py-14 text-center text-sm text-muted">{tab === "open" ? "Nothing needs a reply. Nice." : "None here."}</p>
        ) : (
          <ul className="card flex flex-col divide-y divide-line overflow-hidden">
            {rows.map((c) => (
              <li key={c.id}>
                <Link href={here({ open: c.id })} scroll={false} className={`flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-ground/60 ${sp.open === c.id ? "bg-ground" : ""}`}>
                  <span className="relative">
                    <Avatar name={c.name} />
                    {c.unread && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-surface bg-danger" aria-label="Unread" />}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex items-baseline gap-2">
                      <span className={`truncate text-sm ${c.unread ? "font-bold" : "font-semibold"}`}>{c.name}</span>
                      <span className="truncate text-[13px] text-muted">{complaintSubject(c)}</span>
                      <span className="ml-auto shrink-0 text-xs text-muted">{lagosWhen(c.lastAt)}</span>
                    </span>
                    {c.last && (
                      <span className={`line-clamp-2 text-[13px] ${c.unread ? "text-ink" : "text-ink-2"}`}>
                        {c.last.author === "store" ? "You: " : ""}
                        {c.last.body}
                      </span>
                    )}
                    <span className="flex gap-1.5 pt-1">
                      <span className="tag border border-line text-ink-2">{c.source === "whatsapp" ? "WhatsApp" : "Help form"}</span>
                      {tab === "all" && <span className="tag border border-line text-muted">{complaintStatusLabel(c.status)}</span>}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>

      {opened && (
        <Drawer
          title={`${opened.name} · ${complaintSubject(opened)}`}
          closeHref={here()}
          footer={<ComplaintReply key={opened.id} id={opened.id} phone={opened.phone} status={opened.status} api={whatsappEnabled} />}
        >
          {opened.unread && <MarkRead id={opened.id} />}
          <div className="flex flex-col gap-5 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="tag border border-line text-ink-2">{complaintStatusLabel(opened.status)}</span>
              <span className="font-mono text-[13px] text-muted">{opened.id}</span>
            </div>
            <section className="flex flex-col gap-1">
              <h3 className="text-xs font-semibold text-muted">Customer</h3>
              <p className="font-bold">{opened.name}</p>
              <span className="flex flex-wrap gap-x-4 gap-y-1">
                <a href={`tel:${opened.phone}`} className="num w-fit font-semibold underline decoration-line underline-offset-4">
                  {localPhone(opened.phone)}
                </a>
                {opened.email && (
                  <a href={`mailto:${opened.email}`} className="w-fit break-all font-semibold underline decoration-line underline-offset-4">
                    {opened.email}
                  </a>
                )}
              </span>
              <span className="text-[13px] text-muted">
                {topicLabel(opened.topic)}
                {opened.refId && (
                  <>
                    {" · "}
                    {opened.refId.startsWith("VLT-") ? (
                      <Link href={`/console/orders?open=${opened.refId}`} className="font-mono font-medium text-ink underline decoration-line underline-offset-4">
                        {opened.refId}
                      </Link>
                    ) : (
                      <span className="font-mono">{opened.refId}</span>
                    )}
                  </>
                )}
              </span>
            </section>
            <ol className="flex flex-col gap-3" aria-label="Messages">
              {opened.messages.map((m) => {
                const mine = m.author === "store";
                return (
                  <li key={m.id} className={`flex flex-col gap-1 ${mine ? "items-end" : "items-start"}`}>
                    <p className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 leading-[21px] ${mine ? "bg-ink text-on-ink" : "bg-ground"}`}>{m.body}</p>
                    <span className="px-1 text-xs text-muted">
                      {mine ? (m.byName ?? "You") : opened.name.split(" ")[0]} · {lagosWhen(m.at)} · {VIA[m.via] ?? m.via}
                      {m.waStatus && ` · ${TICKS[m.waStatus] ?? m.waStatus}`}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        </Drawer>
      )}
    </>
  );
}
