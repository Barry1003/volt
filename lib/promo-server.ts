import "server-only";
import type { Prisma } from "@/db";
import { discountFor, normalizeCode, promoProblem, type Promo } from "./promo";

/**
 * Checks a promo code against an order being placed and counts the use, inside the order's transaction.
 * The use is counted with a conditional update, so two orders can't both take the last use.
 * Returns why it was refused, or null. The discount the cart worked out must match what the code gives now.
 */
export async function redeemPromo(
  tx: Prisma.TransactionClient,
  raw: string,
  amounts: { itemsTotal: number; subtotal: number; delivery: number },
  claimed: number,
) {
  const code = normalizeCode(raw);
  const row = await tx.promoCode.findUnique({ where: { code } });
  if (!row) return "That promo code isn’t running any more.";
  const problem = promoProblem(row, new Date(), amounts.subtotal);
  if (problem) return problem;
  const promo: Promo = { code: row.code, kind: row.kind as Promo["kind"], value: row.value, minSubtotal: row.minSubtotal, maxOff: row.maxOff };
  if (discountFor(promo, amounts) !== claimed) return "That promo code has changed since you added it.";
  const counted =
    row.maxUses == null
      ? await tx.promoCode.updateMany({ where: { code, active: true }, data: { uses: { increment: 1 } } })
      : await tx.promoCode.updateMany({ where: { code, active: true, uses: { lt: row.maxUses } }, data: { uses: { increment: 1 } } });
  return counted.count ? null : "That code has been used up.";
}
