"use client";

import { useState, useTransition } from "react";
import {
  assignUnit,
  backToLab,
  releaseUnit,
  setPublished,
} from "@/app/console/stock-actions";
import type { ActionResult } from "@/app/console/actions";
import { Select } from "./fields";

function useAction() {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const run = (fn: () => Promise<ActionResult>) => {
    setError("");
    start(async () => {
      const r = await fn();
      if (!r.ok) setError(r.error);
    });
  };
  const err = error ? (
    <p role="alert" className="text-[13px] font-medium text-danger">
      {error}
    </p>
  ) : null;
  return { pending, run, err };
}

/** Takes a unit off sale and back to the lab. */
export function BackToLab({ id }: { id: string }) {
  const { pending, run, err } = useAction();
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => run(() => backToLab(id))}
        className="btn btn-outline min-h-11 px-4 text-sm disabled:opacity-60"
      >
        {pending ? "Moving…" : "Take off sale for a re-check"}
      </button>
      {err}
    </div>
  );
}

/** On sale or off sale for a listing. Off sale hides it from the shop. */
export function PublishSwitch({
  slug,
  name,
  published,
}: {
  slug: string;
  name: string;
  published: boolean;
}) {
  const { pending, run, err } = useAction();
  const [on, setOn] = useState(published);
  return (
    <span className="flex flex-col items-start gap-1">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={`${name} on sale`}
        disabled={pending}
        onClick={() => {
          const next = !on;
          setOn(next);
          run(async () => {
            const r = await setPublished(slug, next);
            if (!r.ok) setOn(!next);
            return r;
          });
        }}
        className="flex min-h-11 items-center gap-2.5 text-[13px] font-semibold"
      >
        <span
          className={`relative h-6 w-10 rounded-full transition-colors duration-150 ${on ? "bg-action" : "bg-ink/15"}`}
        >
          <span
            className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-surface shadow-sm transition-transform duration-150 ${on ? "translate-x-4" : ""}`}
          />
        </span>
        {on ? "On sale" : "Off sale"}
      </button>
      {err}
    </span>
  );
}

/** Picks a unit on sale for an order line that still needs one. */
export function AssignUnit({
  orderId,
  options,
}: {
  orderId: string;
  options: { id: string; serial: string; battery: number | null }[];
}) {
  const { pending, run, err } = useAction();
  const [pick, setPick] = useState(options[0]?.id ?? "");
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <div className="min-w-0 flex-1">
          <Select
            aria-label="Unit to hold"
            value={pick}
            onChange={(e) => setPick(e.target.value)}
            className="font-mono text-sm"
          >
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.serial}
                {o.battery != null ? ` · ${o.battery}%` : ""}
              </option>
            ))}
          </Select>
        </div>
        <button
          type="button"
          disabled={pending || !pick}
          onClick={() => run(() => assignUnit(orderId, pick))}
          className="btn btn-outline min-h-11 shrink-0 px-4 text-sm disabled:opacity-60"
        >
          {pending ? "Holding…" : "Hold this unit"}
        </button>
      </div>
      {err}
    </div>
  );
}

/** Lets go of a held unit so another can be picked. */
export function ReleaseUnit({
  orderId,
  unitId,
  serial,
}: {
  orderId: string;
  unitId: string;
  serial: string;
}) {
  const { pending, run, err } = useAction();
  return (
    <span className="flex flex-col items-end">
      <button
        type="button"
        aria-label={`Release ${serial}`}
        disabled={pending}
        onClick={() => run(() => releaseUnit(orderId, unitId))}
        className="min-h-11 px-2 text-[13px] font-bold text-accent disabled:opacity-60"
      >
        {pending ? "Releasing…" : "Release"}
      </button>
      {err}
    </span>
  );
}
