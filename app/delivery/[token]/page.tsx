"use client";

import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { naira } from "@/lib/data";
import { DELIVERY_FLOW, deliveryLabel, nextDeliveryStatus } from "@/lib/status";

type DeliveryData = {
  id: string;
  status: string;
  code: string;
  riderName: string;
  assignedAt: string;
  order: {
    id: string;
    customerName: string;
    customerPhone: string;
    area: string;
    street: string | null;
    state: string | null;
    items: { name: string; qty: number; image: string }[];
    total: number;
    method: string;
    speed: string;
  };
};

export default function RiderPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<DeliveryData | null>(null);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);
  const [tracking, setTracking] = useState(false);
  const [codeInput, setCodeInput] = useState("");
  const [codeError, setCodeError] = useState("");
  const watchId = useRef<number | null>(null);
  const locationInterval = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const latestPos = useRef<{ lat: number; lng: number } | null>(null);

  const apiBase = `/api/delivery/${encodeURIComponent(token)}`;

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(apiBase);
      if (!res.ok) { setError("Invalid or expired delivery link."); return; }
      setData(await res.json());
    } catch { setError("Could not load delivery data."); }
  }, [apiBase]);

  // First load: state is set only once the request settles, and not after the page has gone.
  useEffect(() => {
    let live = true;
    fetch(apiBase)
      .then(async (res) => {
        if (!live) return;
        if (!res.ok) { setError("Invalid or expired delivery link."); return; }
        const d = await res.json();
        if (live) setData(d);
      })
      .catch(() => { if (live) setError("Could not load delivery data."); });
    return () => { live = false; };
  }, [apiBase]);

  const advanceStatus = async () => {
    if (!data) return;
    const next = nextDeliveryStatus(data.status);
    if (!next) return;

    if (next === "delivered") {
      if (codeInput !== data.code) {
        setCodeError("Wrong code. Ask the customer for the correct delivery code.");
        return;
      }
    }

    setUpdating(true);
    setCodeError("");
    try {
      const res = await fetch(apiBase, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (res.ok) {
        await fetchData();
        if (next === "delivered") stopTracking();
      } else {
        const e = await res.json().catch(() => ({ error: "Failed" }));
        setError(e.error);
      }
    } catch { setError("Network error."); }
    setUpdating(false);
  };

  const startTracking = () => {
    if (!("geolocation" in navigator)) return;
    setTracking(true);

    watchId.current = navigator.geolocation.watchPosition(
      (pos) => { latestPos.current = { lat: pos.coords.latitude, lng: pos.coords.longitude }; },
      () => {},
      { enableHighAccuracy: true, maximumAge: 10_000 },
    );

    const pushLocation = async () => {
      if (!latestPos.current) return;
      try {
        await fetch(`${apiBase}/location`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(latestPos.current),
        });
      } catch { /* best-effort */ }
    };
    pushLocation();
    locationInterval.current = setInterval(pushLocation, 12_000);
  };

  const stopTracking = () => {
    setTracking(false);
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
    if (locationInterval.current) {
      clearInterval(locationInterval.current);
      locationInterval.current = undefined;
    }
  };

  useEffect(() => () => stopTracking(), []);

  if (error && !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ground px-6">
        <div className="card max-w-md p-8 text-center">
          <Icon name="x" size={40} className="mx-auto text-danger" />
          <h1 className="mt-4 font-display text-xl font-bold">{error}</h1>
          <p className="mt-2 text-sm text-muted">If you think this is wrong, contact volt. support.</p>
        </div>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ground">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-action/20 border-t-action" />
      </main>
    );
  }

  const next = nextDeliveryStatus(data.status);
  const statusIdx = DELIVERY_FLOW.indexOf(data.status as typeof DELIVERY_FLOW[number]);
  const isDelivered = data.status === "delivered";

  const actionLabel: Record<string, string> = {
    picked_up: "Confirm pickup",
    in_transit: "Start delivery",
    arriving: "Almost there",
    delivered: "Confirm delivery",
  };

  return (
    <main className="min-h-screen bg-ground pb-32">
      {/* Header */}
      <header className="bg-ink px-5 pb-6 pt-5 text-white">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-[10px] bg-action text-on-action">
            <Icon name="bolt" size={18} />
          </span>
          <div>
            <span className="text-sm font-bold">Volt Delivery</span>
            <span className="block text-xs text-white/50">Hi, {data.riderName}</span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-lg px-4 pt-4">
        {/* Status badge */}
        <div className={`rounded-2xl px-5 py-4 ${isDelivered ? "bg-success/10 border border-success/20" : "bg-action/10 border border-action/20"}`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">Order {data.order.id}</span>
            <span className={`tag ${isDelivered ? "bg-success/10 text-success" : "bg-action/10 text-on-action"}`}>
              {deliveryLabel(data.status)}
            </span>
          </div>

          {/* Progress dots */}
          <div className="mt-3 flex gap-1.5">
            {DELIVERY_FLOW.map((s, i) => (
              <span
                key={s}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  i <= statusIdx ? (isDelivered ? "bg-success" : "bg-action") : "bg-ink/10"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Delivery address */}
        <section className="card mt-4 p-5">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">Deliver to</h2>
          <div className="flex items-start gap-3">
            <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-ink/5">
              <Icon name="pin" size={18} />
            </span>
            <div>
              <p className="font-bold">{data.order.customerName}</p>
              <p className="text-sm text-muted">{data.order.street ? `${data.order.street}, ` : ""}{data.order.area}{data.order.state ? `, ${data.order.state}` : ""}</p>
              <a href={`tel:${data.order.customerPhone}`} className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-accent">
                <Icon name="call" size={14} /> {data.order.customerPhone}
              </a>
            </div>
          </div>
        </section>

        {/* Items */}
        <section className="card mt-4 p-5">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">
            {(data.order.items as { qty: number }[]).reduce((n, i) => n + i.qty, 0)} items · {naira(data.order.total)}
            {data.order.method === "cod" && <span className="ml-2 tag bg-warning/10 text-warning">Cash on delivery</span>}
          </h2>
          <ul className="flex flex-col gap-2">
            {(data.order.items as { name: string; qty: number }[]).map((item, i) => (
              <li key={i} className="flex items-center gap-3 text-sm">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-plate text-xs font-bold text-muted">{item.qty}x</span>
                <span className="font-medium">{item.name}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* GPS tracking toggle */}
        {!isDelivered && (
          <section className="card mt-4 p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold">Live location sharing</h2>
                <p className="text-xs text-muted">The customer can see where you are</p>
              </div>
              <button
                onClick={tracking ? stopTracking : startTracking}
                className={`btn min-h-10 px-4 text-sm ${tracking ? "btn-primary" : "btn-outline"}`}
              >
                <Icon name={tracking ? "locate" : "locate"} size={16} />
                {tracking ? "Sharing" : "Start"}
              </button>
            </div>
            {tracking && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-success">
                <span className="ring-now h-2 w-2 rounded-full bg-success" /> GPS active — updating every 12s
              </p>
            )}
          </section>
        )}

        {/* Delivery code input (only for final step) */}
        {next === "delivered" && (
          <section className="card mt-4 p-5">
            <h2 className="font-bold">Delivery code</h2>
            <p className="mb-3 text-xs text-muted">Ask the customer for their 4-digit code</p>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={codeInput}
              onChange={(e) => { setCodeInput(e.target.value.replace(/\D/g, "").slice(0, 4)); setCodeError(""); }}
              placeholder="0000"
              className="input text-center font-mono text-2xl tracking-[0.3em]"
            />
            {codeError && <p className="mt-2 text-sm font-medium text-danger">{codeError}</p>}
          </section>
        )}

        {/* Delivered confirmation */}
        {isDelivered && (
          <section className="card mt-4 bg-success/5 border-success/20 p-5 text-center">
            <Icon name="check" size={40} className="mx-auto text-success" />
            <h2 className="mt-2 font-display text-xl font-bold">Delivery complete</h2>
            <p className="mt-1 text-sm text-muted">Thanks for delivering {data.order.id}.</p>
          </section>
        )}
      </div>

      {/* Fixed bottom action button */}
      {next && (
        <div className="fixed inset-x-0 bottom-0 border-t border-line bg-ground p-4">
          <button
            onClick={advanceStatus}
            disabled={updating || (next === "delivered" && codeInput.length < 4)}
            className="btn btn-primary w-full min-h-[52px] text-base font-bold disabled:opacity-50"
          >
            {updating ? "Updating..." : actionLabel[next] || deliveryLabel(next)}
          </button>
        </div>
      )}

      {error && data && (
        <div className="fixed top-4 left-4 right-4 z-50 rounded-xl bg-danger/10 border border-danger/20 p-3 text-center text-sm font-medium text-danger">
          {error}
        </div>
      )}
    </main>
  );
}
