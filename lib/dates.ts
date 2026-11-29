const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

/** "Mon 30 Nov" */
export const dayLabel = (d: Date) => `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
/** "30 Nov" */
export const shortDate = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
export const weekday = (d: Date) => DAYS[d.getDay()];

/** "10:42am" */
export const clock = (d: Date) => {
  const h = d.getHours();
  const m = d.getMinutes().toString().padStart(2, "0");
  return `${h % 12 || 12}:${m}${h < 12 ? "am" : "pm"}`;
};

/** Parse "2:30pm" onto a given day. */
export const atTime = (day: Date, slot: string) => {
  const m = slot.match(/(\d+):(\d+)(am|pm)/);
  const x = new Date(day);
  if (!m) return x;
  let h = +m[1] % 12;
  if (m[3] === "pm") h += 12;
  x.setHours(h, +m[2], 0, 0);
  return x;
};
