/** Nigerian phone numbers: 11 digits starting with 0 (0803 412 5590) or +234 followed by 10 digits. */
export function isNigerianPhone(input: string): boolean {
  const d = input.replace(/\D/g, "");
  return (d.length === 11 && d.startsWith("0")) || (d.length === 13 && d.startsWith("234"));
}

export const isEmail = (s: string) => /^\S+@\S+\.\S+$/.test(s.trim());

/** 0803 412 5590 or +234 803 412 5590 → +2348034125590 (the form SMS providers and the auth server expect). */
export function toE164(input: string): string {
  const d = input.replace(/\D/g, "");
  return d.startsWith("234") ? `+${d}` : `+234${d.replace(/^0/, "")}`;
}

/** +2348034125590 → 0803 412 5590, how people write it. */
export function localPhone(e164: string): string {
  const d = "0" + e164.replace(/^\+?234/, "");
  return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`;
}
