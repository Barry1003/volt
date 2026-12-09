import "server-only";
import { accountsEnabled } from "@/db";
import { getAuth } from "./auth-server";

/** The signed-in user for this request, or null (also null when accounts are off). */
export async function currentUser(req: Request) {
  if (!accountsEnabled) return null;
  const s = await (await getAuth()).api.getSession({ headers: req.headers });
  return s?.user ?? null;
}

export const json = (body: unknown, status = 200) => Response.json(body, { status });
export const off = () => json({ message: "Accounts aren't switched on yet." }, 503);
