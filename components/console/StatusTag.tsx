import { orderLabel, repairLabel } from "@/lib/status";

/**
 * Status badge with color-coded backgrounds.
 * New/urgent → solid dark, processing → amber, ready → blue, done → green, error → red.
 */
export function StatusTag({ kind, status, pickup }: { kind: "order" | "repair"; status: string; pickup?: boolean }) {
  const label = kind === "order" ? orderLabel(status, pickup) : repairLabel(status);
  const tone = badgeTone(status);
  return <span className={`tag shrink-0 whitespace-nowrap ${tone}`}>{label}</span>;
}

function badgeTone(status: string): string {
  switch (status) {
    case "placed":
    case "booked":
      return "bg-ink text-white";
    case "lab_check":
    case "diagnosing":
    case "awaiting_approval":
      return "bg-warning/10 text-warning";
    case "packed":
    case "checked_in":
    case "repairing":
    case "ready":
      return "bg-info/10 text-info";
    case "out_for_delivery":
      return "bg-ink/8 text-ink";
    case "delivered":
    case "collected":
      return "bg-success/10 text-success";
    case "returned":
    case "cancelled":
      return "bg-danger/10 text-danger";
    default:
      return "border border-line text-muted";
  }
}
