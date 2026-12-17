"use client";

import { useState, useTransition } from "react";
import { dispatchOrder } from "@/app/console/actions";

export function DispatchForm({ orderId, from }: { orderId: string; from: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="btn btn-primary min-h-11 w-full px-4 text-sm">
        Hand to rider
      </button>
    );
  }

  const submit = () => {
    setError("");
    start(async () => {
      const r = await dispatchOrder(orderId, from, name, phone);
      if (!r.ok) setError(r.error);
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-bold">Assign a rider</p>
      <input
        type="text"
        placeholder="Rider name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="input"
      />
      <input
        type="tel"
        placeholder="Rider phone (+234...)"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        className="input"
      />
      <div className="flex gap-2">
        <button
          onClick={submit}
          disabled={pending || !name.trim() || !phone.trim()}
          className="btn btn-primary flex-1 min-h-11 px-4 text-sm disabled:opacity-50"
        >
          {pending ? "Dispatching..." : "Dispatch"}
        </button>
        <button onClick={() => setOpen(false)} disabled={pending} className="btn btn-outline min-h-11 px-4 text-sm">
          Cancel
        </button>
      </div>
      {error && <p role="alert" className="text-[13px] font-medium text-danger">{error}</p>}
    </div>
  );
}
