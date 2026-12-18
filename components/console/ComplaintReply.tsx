"use client";

import { useEffect, useState, useTransition } from "react";
import { markComplaintRead, replyToComplaint, setComplaintStatus } from "@/app/console/complaint-actions";
import { whatsappLink } from "@/lib/store";

/** Marks the open complaint read once the owner has it on screen. */
export function MarkRead({ id }: { id: string }) {
  useEffect(() => {
    markComplaintRead(id).catch(() => {});
  }, [id]);
  return null;
}

/**
 * The reply box under a complaint. With WhatsApp set up, Send goes straight to the customer. Without it,
 * Send opens the owner's own WhatsApp with the reply typed in (they press send there), and saves a copy here.
 */
export function ComplaintReply({ id, phone, status, api }: { id: string; phone: string; status: string; api: boolean }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const [doing, setDoing] = useState("");

  const send = () => {
    setError("");
    setNote("");
    // Opened here, in the click, so the browser doesn't block it as a pop-up.
    if (!api) window.open(whatsappLink(phone, text.trim()), "_blank", "noopener,noreferrer");
    setDoing("send");
    start(async () => {
      const r = await replyToComplaint(id, text, api ? "api" : "wa_link");
      if (!r.ok) return setError(r.error);
      setText("");
      if (r.warning) setError(r.warning);
      else setNote(api ? "Sent on WhatsApp." : "Saved. Press send in WhatsApp if you haven't yet.");
    });
  };
  const move = (to: string) => {
    setError("");
    setDoing(to);
    start(async () => {
      const r = await setComplaintStatus(id, to);
      if (!r.ok) setError(r.error);
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="reply" className="sr-only">
        Reply
      </label>
      <textarea
        id="reply"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && text.trim().length > 1) send();
        }}
        rows={3}
        maxLength={2000}
        placeholder={api ? "Write a reply. It goes to their WhatsApp." : "Write a reply. Send opens your WhatsApp with it typed in."}
        className="input min-h-20 resize-y py-2.5 text-sm"
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={send} disabled={pending || text.trim().length < 2} className="btn btn-primary min-h-11 flex-1 px-4 text-sm disabled:opacity-50">
          {pending && doing === "send" ? "Sending…" : api ? "Send on WhatsApp" : "Send with my WhatsApp"}
        </button>
        {status !== "resolved" ? (
          <button type="button" onClick={() => move("resolved")} disabled={pending} className="btn btn-outline min-h-11 px-4 text-sm disabled:opacity-60">
            {pending && doing === "resolved" ? "Saving…" : "Mark resolved"}
          </button>
        ) : (
          <button type="button" onClick={() => move("open")} disabled={pending} className="btn btn-outline min-h-11 px-4 text-sm disabled:opacity-60">
            {pending && doing === "open" ? "Saving…" : "Reopen"}
          </button>
        )}
      </div>
      {(error || note) && (
        <p role={error ? "alert" : "status"} className={`text-[13px] font-medium ${error ? "text-danger" : "text-success"}`}>
          {error || note}
        </p>
      )}
    </div>
  );
}
