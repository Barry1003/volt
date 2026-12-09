import { addDays, dayLabel } from "./dates";

/** Standard delivery leaves the next morning if ordered by 6pm, otherwise the day after. */
export const CUTOFF_HOUR = 18;
/** Express (same day, within 4 hours) only when ordered before noon. */
export const EXPRESS_CUTOFF_HOUR = 12;
/** Riders leave the store at this hour on the delivery day. */
export const DISPATCH_HOUR = 9;

export const LAGOS = "Lagos";

export function standardDeliveryDay(placed: Date): Date {
  const d = addDays(placed, placed.getHours() >= CUTOFF_HOUR ? 2 : 1);
  d.setHours(DISPATCH_HOUR, 0, 0, 0);
  return d;
}

export const expressOpen = (now: Date, state = LAGOS) => state === LAGOS && now.getHours() < EXPRESS_CUTOFF_HOUR;

/** "today", "tomorrow" or "Thu 10 Dec", relative to `now`. */
export function relDay(d: Date, now: Date): string {
  const a = new Date(d);
  a.setHours(0, 0, 0, 0);
  const b = new Date(now);
  b.setHours(0, 0, 0, 0);
  const diff = Math.round((a.getTime() - b.getTime()) / 86_400_000);
  if (diff === 0) return "today";
  if (diff === 1) return "tomorrow";
  if (diff === -1) return "yesterday";
  return dayLabel(d);
}

export const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
