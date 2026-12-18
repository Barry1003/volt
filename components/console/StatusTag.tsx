import { orderLabel, repairLabel } from "@/lib/status";

export type Tone = "new" | "warning" | "info" | "neutral" | "success" | "danger";

const TONES: Record<Tone, string> = {
  new: "bg-ink text-on-ink",
  warning: "bg-warning/12 text-warning",
  info: "bg-info/12 text-info",
  neutral: "bg-plate text-ink-2",
  success: "bg-success/12 text-success",
  danger: "bg-danger/12 text-danger",
};

/** A badge in one of the console's six tones, with a dot so the state reads without colour too. */
export function Badge({ tone, children, dot = true }: { tone: Tone; children: React.ReactNode; dot?: boolean }) {
  return (
    <span className={`tag shrink-0 whitespace-nowrap ${TONES[tone]}`}>
      {dot && tone !== "new" && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  );
}

/**
 * Order or repair status badge. New/waiting on us → solid ink, in the lab or diagnosing → amber,
 * packed or in progress → blue, out with the rider → grey, done → green, returned or cancelled → red.
 */
export function StatusTag({ kind, status, pickup }: { kind: "order" | "repair"; status: string; pickup?: boolean }) {
  const label = kind === "order" ? orderLabel(status, pickup) : repairLabel(status);
  return <Badge tone={statusTone(status)}>{label}</Badge>;
}

export function statusTone(status: string): Tone {
  switch (status) {
    case "placed":
    case "booked":
      return "new";
    case "lab_check":
    case "diagnosing":
    case "awaiting_approval":
      return "warning";
    case "packed":
    case "checked_in":
    case "repairing":
    case "ready":
      return "info";
    case "out_for_delivery":
      return "neutral";
    case "delivered":
    case "collected":
      return "success";
    case "returned":
    case "cancelled":
      return "danger";
    default:
      return "neutral";
  }
}
