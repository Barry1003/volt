import { addDays, dayLabel } from "./dates";
import { DEFAULT_TIMES, type DeliveryTimes } from "./shop-settings";

/** Standard delivery leaves the next morning if ordered by 6pm, otherwise the day after. The owner can change these in Settings. */
export const CUTOFF_HOUR = DEFAULT_TIMES.cutoff;
/** Express (same day, within 4 hours) only when ordered before noon. */
export const EXPRESS_CUTOFF_HOUR = DEFAULT_TIMES.expressCutoff;
/** Riders leave the store at this hour on the delivery day. */
export const DISPATCH_HOUR = DEFAULT_TIMES.dispatch;

export const LAGOS = "Lagos";

export function standardDeliveryDay(placed: Date, t: DeliveryTimes = DEFAULT_TIMES): Date {
  const d = addDays(placed, placed.getHours() >= t.cutoff ? 2 : 1);
  d.setHours(t.dispatch, 0, 0, 0);
  return d;
}

export const expressOpen = (now: Date, state = LAGOS, t: DeliveryTimes = DEFAULT_TIMES) => t.express && state === LAGOS && now.getHours() < t.expressCutoff;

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
