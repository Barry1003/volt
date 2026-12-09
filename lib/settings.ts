import type { Fees } from "./cart-math";

export type FeeErrors = Partial<Record<keyof Fees, string>>;

const LIMITS: Record<keyof Fees, { min: number; max: number; name: string }> = {
  standard: { min: 0, max: 100_000, name: "Standard delivery" },
  express: { min: 0, max: 200_000, name: "Express delivery" },
  freeFrom: { min: 1_000, max: 50_000_000, name: "Free delivery from" },
};

/** Whole naira within sensible bounds; the message names the field and how to fix it. */
export function checkFees(f: Partial<Record<keyof Fees, number | null>>): FeeErrors {
  const errors: FeeErrors = {};
  for (const k of Object.keys(LIMITS) as (keyof Fees)[]) {
    const v = f[k];
    const { min, max, name } = LIMITS[k];
    if (v == null || Number.isNaN(v)) errors[k] = `Enter an amount for ${name.toLowerCase()}.`;
    else if (!Number.isInteger(v) || v < min || v > max)
      errors[k] = `${name} must be whole naira from ₦${min.toLocaleString("en-NG")} to ₦${max.toLocaleString("en-NG")}.`;
  }
  return errors;
}
