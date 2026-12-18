import { SettingsBack } from "@/components/console/SettingsNav";
import { NotifyForm, Row, SettingsCard } from "@/components/console/SettingsForms";
import { Icon } from "@/components/icons";
import { getDb } from "@/db";
import { lagosWhen } from "@/lib/lagos";
import { baseUrl, getNotifySettings } from "@/lib/notify";
import { staffState } from "@/lib/staff";
import { localPhone } from "@/lib/validate";
import { whatsappEnabled, whatsappInbound } from "@/lib/whatsapp";
import { TEMPLATES } from "@/lib/whatsapp-templates";

const STATUS: Record<string, string> = { skipped: "Not sent (not connected)", sent: "Sent", delivered: "Delivered", read: "Read", failed: "Failed" };

export default async function WhatsappSettings() {
  if ((await staffState()).state !== "staff") return null;
  const [s, log] = await Promise.all([getNotifySettings(), (await getDb()).whatsappLog.findMany({ orderBy: { at: "desc" }, take: 8 })]);
  return (
    <>
      <SettingsBack />
      <SettingsCard title="Connection" sub="The keys live in the site's hosting settings, not here.">
        <Row label="Sending" sub="Order updates, replies and alerts.">
          <Status on={whatsappEnabled} yes="Connected" no="Not connected yet. Messages are logged below but not sent, and complaint replies open your own WhatsApp." />
        </Row>
        <Row label="Receiving" sub="Customer messages to the shop's WhatsApp number land in Complaints.">
          <Status on={whatsappInbound} yes="Connected" no="Not connected yet." />
          <span className="flex flex-col gap-1 text-[13px] text-muted">
            Webhook address for the Meta app:
            <code className="w-fit break-all rounded-md bg-ground px-2 py-1 font-mono text-xs text-ink">{baseUrl()}/api/whatsapp/webhook</code>
          </span>
        </Row>
      </SettingsCard>
      <NotifyForm initial={{ ...s, alertTo: s.alertTo ? localPhone(s.alertTo) : "" }} connected={whatsappEnabled} />
      <SettingsCard title="Message templates" sub="WhatsApp only sends these once Meta approves them. They're submitted with one command during setup.">
        {Object.entries(TEMPLATES).map(([name, t]) => (
          <Row key={name} label={t.about} sub={<code className="font-mono text-xs">{name}</code>}>
            <p className="text-[13px] leading-5 text-ink-2">{t.body}</p>
          </Row>
        ))}
      </SettingsCard>
      <SettingsCard title="Recently sent" sub="The last WhatsApp messages the shop tried to send.">
        {log.length === 0 ? (
          <p className="px-4 py-6 text-center text-[13px] text-muted lg:px-6">Nothing yet.</p>
        ) : (
          log.map((l) => (
            <div key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-0.5 px-4 py-2.5 text-[13px] lg:px-6">
              <span className="font-semibold">{TEMPLATES[l.template as keyof typeof TEMPLATES]?.about ?? l.template}</span>
              <span className="num text-muted">{localPhone(l.to)}</span>
              {l.refId && <span className="font-mono text-xs text-muted">{l.refId}</span>}
              <span className={`ml-auto ${l.status === "failed" ? "text-danger" : l.status === "skipped" ? "text-muted" : "text-success"}`} title={l.error ?? undefined}>
                {STATUS[l.status] ?? l.status}
              </span>
              <span className="w-full text-xs text-muted sm:w-auto">{lagosWhen(l.at)}</span>
            </div>
          ))
        )}
      </SettingsCard>
    </>
  );
}

function Status({ on, yes, no }: { on: boolean; yes: string; no: string }) {
  return on ? (
    <span className="flex items-center gap-2 text-sm font-semibold text-success">
      <Icon name="check" size={16} /> {yes}
    </span>
  ) : (
    <span className="text-sm text-muted">{no}</span>
  );
}
