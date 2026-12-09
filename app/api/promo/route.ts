import { accountsEnabled, getDb } from "@/db";
import { isCodeShape, normalizeCode, promoProblem, type Promo } from "@/lib/promo";
import { json } from "@/lib/session-server";

/**
 * Looks up a promo code for the cart. The minimum spend is left to the cart (it shows how much more to add);
 * the order is checked again, in full, when it is placed.
 */
export async function GET(req: Request) {
  if (!accountsEnabled) return json({ message: "Promo codes aren’t available right now." }, 503);
  const code = normalizeCode(new URL(req.url).searchParams.get("code") ?? "");
  if (!isCodeShape(code)) return json({ message: "Codes are 3 to 20 letters and digits." }, 400);
  const db = await getDb();
  const row = await db.promoCode.findUnique({ where: { code } });
  if (!row) return json({ message: "We don’t know that code. Check the spelling." }, 404);
  const problem = promoProblem(row, new Date());
  if (problem) return json({ message: problem }, 410);
  const promo: Promo = { code: row.code, kind: row.kind as Promo["kind"], value: row.value, minSubtotal: row.minSubtotal, maxOff: row.maxOff };
  return json(promo);
}
