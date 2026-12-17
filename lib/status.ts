/** Order and repair statuses, in the order work moves through them. Shared by the console and the shop. */

export const ORDER_FLOW = ["placed", "lab_check", "packed", "out_for_delivery", "delivered"] as const;
export const ORDER_STATUSES = [...ORDER_FLOW, "returned", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Labels, with pickup orders worded for the counter. */
export function orderLabel(s: string, pickup = false): string {
  switch (s) {
    case "placed": return "New";
    case "lab_check": return "Lab check";
    case "packed": return "Packed";
    case "out_for_delivery": return pickup ? "Ready for pickup" : "Out for delivery";
    case "delivered": return pickup ? "Collected" : "Delivered";
    case "returned": return "Returned";
    case "cancelled": return "Cancelled";
    default: return s;
  }
}

/** The one forward step from here, or null at the end (or once returned or cancelled). */
export function nextOrderStatus(s: string): OrderStatus | null {
  const i = ORDER_FLOW.indexOf(s as (typeof ORDER_FLOW)[number]);
  return i >= 0 && i < ORDER_FLOW.length - 1 ? ORDER_FLOW[i + 1] : null;
}

/** Button text for that step: a verb and what it does. */
export function orderAction(next: OrderStatus, pickup = false): string {
  switch (next) {
    case "lab_check": return "Start lab check";
    case "packed": return "Mark as packed";
    case "out_for_delivery": return pickup ? "Mark ready for pickup" : "Hand to rider";
    case "delivered": return pickup ? "Mark as collected" : "Mark as delivered";
    default: return orderLabel(next, pickup);
  }
}

export const REPAIR_FLOW = ["booked", "checked_in", "diagnosing", "awaiting_approval", "repairing", "ready", "collected"] as const;
export const REPAIR_STATUSES = [...REPAIR_FLOW, "cancelled"] as const;
export type RepairStatus = (typeof REPAIR_STATUSES)[number];

const REPAIR_LABELS: Record<string, string> = {
  booked: "Booked",
  checked_in: "Checked in",
  diagnosing: "Diagnosing",
  awaiting_approval: "Waiting for approval",
  repairing: "Repairing",
  ready: "Ready",
  collected: "Collected",
  cancelled: "Cancelled",
};
export const repairLabel = (s: string) => REPAIR_LABELS[s] ?? s;

export function nextRepairStatus(s: string): RepairStatus | null {
  const i = REPAIR_FLOW.indexOf(s as (typeof REPAIR_FLOW)[number]);
  return i >= 0 && i < REPAIR_FLOW.length - 1 ? REPAIR_FLOW[i + 1] : null;
}

export function repairAction(next: RepairStatus): string {
  switch (next) {
    case "checked_in": return "Check in";
    case "diagnosing": return "Start diagnosis";
    case "awaiting_approval": return "Send quote";
    case "repairing": return "Quote approved";
    case "ready": return "Mark as ready";
    case "collected": return "Mark as collected";
    default: return repairLabel(next);
  }
}

/** Delivery sub-statuses (rider's journey from store to buyer). */
export const DELIVERY_FLOW = ["assigned", "picked_up", "in_transit", "arriving", "delivered"] as const;
export type DeliveryStatus = (typeof DELIVERY_FLOW)[number];

export function deliveryLabel(s: string): string {
  switch (s) {
    case "assigned": return "Assigned";
    case "picked_up": return "Picked up";
    case "in_transit": return "In transit";
    case "arriving": return "Arriving";
    case "delivered": return "Delivered";
    default: return s;
  }
}

export function nextDeliveryStatus(s: string): DeliveryStatus | null {
  const i = DELIVERY_FLOW.indexOf(s as DeliveryStatus);
  return i >= 0 && i < DELIVERY_FLOW.length - 1 ? DELIVERY_FLOW[i + 1] : null;
}

/** Statuses a customer would call "still open". */
export const orderIsOpen = (s: string) => s !== "delivered" && s !== "returned" && s !== "cancelled";
export const repairIsOpen = (s: string) => s !== "collected" && s !== "cancelled";
