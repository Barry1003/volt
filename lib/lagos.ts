/**
 * Times in the store's own zone (Lagos, UTC+1 all year), whatever zone the server runs in.
 * The console is rendered on the server, which on Vercel runs in UTC.
 */
const TZ = "Africa/Lagos";
const OFFSET_MS = 60 * 60 * 1000;

const parts = (d: Date) => {
  const l = new Date(d.getTime() + OFFSET_MS);
  return { y: l.getUTCFullYear(), m: l.getUTCMonth(), d: l.getUTCDate() };
};

/** "2026-12-09" for the Lagos calendar day of `d`. */
export function lagosDayKey(d = new Date()) {
  const p = parts(d);
  return `${p.y}-${String(p.m + 1).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
}

/** The instant Lagos's day began. */
export function lagosStartOfDay(d = new Date()) {
  const p = parts(d);
  return new Date(Date.UTC(p.y, p.m, p.d) - OFFSET_MS);
}

/** "10:42am" in Lagos. */
export function lagosClock(d: Date) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }).format(d).replace(" ", "").toLowerCase();
}

/** "Today, 10:42am", "Yesterday, 4:05pm" or "Mon 7 Dec, 9:00am", in Lagos. */
export function lagosWhen(d: Date, now = new Date()) {
  const diff = Math.round((lagosStartOfDay(now).getTime() - lagosStartOfDay(d).getTime()) / 86_400_000);
  const day =
    diff === 0
      ? "Today"
      : diff === 1
        ? "Yesterday"
        : new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" }).format(d);
  return `${day}, ${lagosClock(d)}`;
}

/** "Wed 9 Dec" for a "2026-12-09" key. */
export function dayKeyLabel(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(new Date(Date.UTC(y, m - 1, d)));
}
