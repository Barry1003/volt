import "server-only";
import { accountsEnabled, getDb } from "@/db";
import { DEFAULT_FEES, type Fees } from "./cart-math";

/** Delivery fees as staff last saved them, or the defaults. */
export async function getFees(): Promise<Fees> {
  if (!accountsEnabled) return DEFAULT_FEES;
  const row = await (await getDb()).storeSettings.findUnique({ where: { id: 1 } });
  return row ? { standard: row.standardFee, express: row.expressFee, freeFrom: row.freeDeliveryFrom } : DEFAULT_FEES;
}
