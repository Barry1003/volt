/** "2:30pm" → minutes after midnight, for sorting slots. Unknown text sorts last. */
export function slotMinutes(slot: string) {
  const m = slot.match(/(\d+):(\d+)\s*(am|pm)/i);
  if (!m) return 24 * 60;
  return ((+m[1] % 12) + (m[3].toLowerCase() === "pm" ? 12 : 0)) * 60 + +m[2];
}
