"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Footer, MobileBar, MobileTabBar, SiteHeader } from "@/components/chrome";
import { Icon } from "@/components/icons";
import { useSession } from "@/lib/auth";
import { complaintText, whatsappLink } from "@/lib/store";
import { useContact } from "@/lib/store-info";
import { TOPICS, type ComplaintDraft, type ComplaintErrors } from "@/lib/complaints";
import { localPhone } from "@/lib/validate";

/** The help page: a form that lands in the owner's complaints inbox, with WhatsApp and a call as the other ways in. */
export function HelpForm({ refId, topic, formOn }: { refId: string; topic: string; formOn: boolean }) {
  const router = useRouter();
  const c = useContact();
  const { user } = useSession();
  const [d, setD] = useState<ComplaintDraft>({ name: "", phone: "", email: "", topic, refId, message: "" });
  const [errors, setErrors] = useState<ComplaintErrors & { form?: string }>({});
  const [sending, setSending] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const [filledFor, setFilledFor] = useState<string | null>(null);

  // A signed-in customer doesn't type their name and number again (filled in once, as soon as the session is known).
  if (user && filledFor !== user.id) {
    setFilledFor(user.id);
    setD((x) => ({ ...x, name: x.name || user.name, phone: x.phone || (user.phone ? localPhone(user.phone) : ""), email: x.email || user.email }));
  }

  const set = (k: keyof ComplaintDraft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setD({ ...d, [k]: e.target.value });
    if (errors[k]) setErrors({ ...errors, [k]: undefined });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/complaints", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.token) {
        router.push(`/help/${encodeURIComponent(body.token)}?sent=1`);
        return;
      }
      setErrors(body.errors ?? { form: body.message ?? "We couldn't send that. Try again in a minute." });
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
    } catch {
      setErrors({ form: "You seem to be offline. Check your connection and try again." });
    }
    setSending(false);
  };

  const wa = c.whatsapp ? whatsappLink(c.whatsapp, complaintText(refId || undefined, refId.startsWith("REP-") ? "repair" : "order")) : null;

  return (
    <>
      <SiteHeader />
      <MobileBar title="Get help" />
      <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col gap-6 px-4 pb-16 pt-6 md:pb-28 md:pt-12">
        <div className="hidden flex-col gap-2 md:flex">
          <h1 className="font-display text-4xl font-bold tracking-[-0.03em]">Get help</h1>
          <p className="text-[17px] font-medium text-ink-2">Tell us what went wrong. The owner reads every message and replies on WhatsApp or by text.</p>
        </div>
        <p className="text-[15px] font-medium text-ink-2 md:hidden">Tell us what went wrong. The owner reads every message and replies on WhatsApp or by text.</p>

        {formOn ? (
          <form ref={form} onSubmit={submit} noValidate className="card flex flex-col gap-4 p-4 md:p-6">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Your name" name="name" value={d.name} onChange={set("name")} error={errors.name} autoComplete="name" />
              <Field label="Phone number" name="phone" value={d.phone} onChange={set("phone")} error={errors.phone} inputMode="tel" autoComplete="tel" placeholder="0803 412 5590" hint="We reply on WhatsApp, or by text." />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="f-topic" className="text-[13px] font-bold">
                  What is it about?
                </label>
                <div className="relative">
                  <select id="f-topic" value={d.topic} onChange={set("topic")} aria-invalid={!!errors.topic} className="input w-full appearance-none pr-10">
                    <option value="" disabled>
                      Pick one
                    </option>
                    {TOPICS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                  <Icon name="down" size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted" />
                </div>
                {errors.topic && <p className="text-[13px] font-medium text-danger">{errors.topic}</p>}
              </div>
              <Field label="Order or ticket number" name="refId" value={d.refId} onChange={set("refId")} error={errors.refId} placeholder="VLT-7KQ2MX" hint="If you have one." autoCapitalize="characters" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="f-message" className="text-[13px] font-bold">
                What happened?
              </label>
              <textarea
                id="f-message"
                value={d.message}
                onChange={set("message")}
                rows={5}
                maxLength={2000}
                aria-invalid={!!errors.message}
                placeholder="The screen has a scratch on the left side that wasn't in the photos."
                className="input min-h-32 resize-y py-3 leading-[22px]"
              />
              {errors.message && <p className="text-[13px] font-medium text-danger">{errors.message}</p>}
            </div>
            <Field label="Email (optional)" name="email" type="email" value={d.email} onChange={set("email")} error={errors.email} autoComplete="email" />
            {errors.form && (
              <p role="alert" className="text-[13px] font-semibold text-danger">
                {errors.form}
              </p>
            )}
            <button type="submit" disabled={sending} className="btn btn-primary py-4 text-base disabled:opacity-60">
              {sending ? "Sending…" : "Send to volt."}
            </button>
          </form>
        ) : null}

        {(wa || c.phone) && (
          <section className="flex flex-col gap-2.5">
            <h2 className="text-[13px] font-bold text-muted">{formOn ? "Or reach us directly" : "Reach us directly"}</h2>
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="card flex items-center gap-3 px-4 py-3.5 transition hover:border-ink/20">
                <Icon name="chat" size={18} />
                <span className="flex-1 text-[15px] font-bold">Chat with us on WhatsApp</span>
                <Icon name="right" size={16} className="text-muted-2" />
              </a>
            )}
            {c.phone && (
              <a href={`tel:${c.phone}`} className="card flex items-center gap-3 px-4 py-3.5 transition hover:border-ink/20">
                <Icon name="call" size={18} />
                <span className="flex-1 text-[15px] font-bold">Call {localPhone(c.phone)}</span>
                <Icon name="right" size={16} className="text-muted-2" />
              </a>
            )}
          </section>
        )}
        {!formOn && !wa && !c.phone && <p className="card px-4 py-6 text-center text-[15px] text-muted">Visit the store and ask for help at the counter.</p>}
      </main>
      <Footer />
      <MobileTabBar />
    </>
  );
}

function Field({ label, error, hint, ...props }: { label: string; error?: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = `f-${props.name}`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-bold">
        {label}
      </label>
      <input id={id} className="input" aria-invalid={!!error} aria-describedby={error || hint ? `${id}-note` : undefined} {...props} />
      {error ? (
        <p id={`${id}-note`} className="text-[13px] font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-note`} className="text-[13px] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
