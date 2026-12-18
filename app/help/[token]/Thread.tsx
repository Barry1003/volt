"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Footer, MobileBar, MobileTabBar, SiteHeader } from "@/components/chrome";
import { Icon } from "@/components/icons";

type Msg = { id: string; mine: boolean; body: string; when: string };

export function Thread({ token, sent, complaint: c, messages }: { token: string; sent: boolean; complaint: { id: string; subject: string; status: string; first: string }; messages: Msg[] }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`/api/complaints/${encodeURIComponent(token)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: text }) });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        setText("");
        router.refresh();
      } else setError(body.message ?? "We couldn't send that. Try again.");
    } catch {
      setError("You seem to be offline. Check your connection and try again.");
    }
    setSending(false);
  };

  return (
    <>
      <SiteHeader />
      <MobileBar title="Your message" />
      <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col gap-5 px-4 pb-16 pt-6 md:pb-28 md:pt-12">
        {sent && (
          <div role="status" className="card flex items-start gap-3 border-success/30 px-4 py-3.5">
            <Icon name="check" size={18} className="mt-0.5 text-success" />
            <p className="text-[15px] font-medium">
              Thanks, {c.first}. We got it and will reply on WhatsApp or by text. Keep this page to see replies here too.
            </p>
          </div>
        )}
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="font-display text-[26px] font-bold tracking-[-0.02em] md:text-4xl">{c.subject}</h1>
          <span className="font-mono text-[13px] text-muted">{c.id}</span>
        </div>
        {c.status === "resolved" && <p className="text-[15px] text-muted">We marked this as sorted. If it isn’t, write below and it opens again.</p>}

        <ol className="flex flex-col gap-3" aria-label="Messages">
          {messages.map((m) => (
            <li key={m.id} className={`flex flex-col gap-1 ${m.mine ? "items-end" : "items-start"}`}>
              <p className={`max-w-[85%] whitespace-pre-wrap rounded-[16px] px-4 py-2.5 text-[15px] leading-[22px] ${m.mine ? "bg-ink text-white" : "card"}`}>{m.body}</p>
              <span className="px-1 text-xs text-muted">
                {m.mine ? "You" : "volt."} · {m.when}
              </span>
            </li>
          ))}
        </ol>

        <form onSubmit={send} className="flex flex-col gap-2">
          <label htmlFor="f-more" className="text-[13px] font-bold">
            Add something
          </label>
          <textarea id="f-more" value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={2000} className="input min-h-24 resize-y py-3" />
          {error && <p className="text-[13px] font-medium text-danger">{error}</p>}
          <button type="submit" disabled={sending || text.trim().length < 2} className="btn btn-primary py-3.5 text-[15px] disabled:opacity-50">
            {sending ? "Sending…" : "Send"}
          </button>
        </form>
        <Link href="/" className="text-center text-[15px] font-semibold text-muted underline decoration-line underline-offset-4">
          Back to the shop
        </Link>
      </main>
      <Footer />
      <MobileTabBar />
    </>
  );
}
