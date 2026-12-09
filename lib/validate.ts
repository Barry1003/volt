/** Nigerian phone numbers: 11 digits starting with 0 (0803 412 5590) or +234 followed by 10 digits. */
export function isNigerianPhone(input: string): boolean {
  const d = input.replace(/\D/g, "");
  return (d.length === 11 && d.startsWith("0")) || (d.length === 13 && d.startsWith("234"));
}

export const isEmail = (s: string) => /^\S+@\S+\.\S+$/.test(s.trim());
