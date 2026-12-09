import { orderLabel, repairLabel } from "@/lib/status";

/**
 * Status as a word in a quiet tag. Colour only marks what needs a person (new, waiting for approval)
 * or is finished (delivered, collected); everything in between stays neutral.
 */
export function StatusTag({ kind, status, pickup }: { kind: "order" | "repair"; status: string; pickup?: boolean }) {
  const label = kind === "order" ? orderLabel(status, pickup) : repairLabel(status);
  const tone =
    status === "placed" || status === "booked" || status === "awaiting_approval"
      ? "bg-ink text-white"
      : status === "delivered" || status === "collected"
        ? "border border-success/40 text-success"
        : status === "returned" || status === "cancelled"
          ? "border border-danger/40 text-danger"
          : "border border-line text-ink-2";
  return <span className={`tag shrink-0 whitespace-nowrap ${tone}`}>{label}</span>;
}
