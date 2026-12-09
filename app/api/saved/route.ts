import { and, eq, notInArray } from "drizzle-orm";
import { z } from "zod";
import { accountsEnabled, getDb } from "@/db";
import { savedItem } from "@/db/schema";
import { getProduct } from "@/lib/data";
import { currentUser, json, off } from "@/lib/session-server";

const signInFirst = () => json({ message: "Sign in to keep saved items." }, 401);

/** The signed-in customer's saved products. */
export async function GET(req: Request) {
  if (!accountsEnabled) return off();
  const user = await currentUser(req);
  if (!user) return signInFirst();
  const db = await getDb();
  const rows = await db.select({ slug: savedItem.slug }).from(savedItem).where(eq(savedItem.userId, user.id)).orderBy(savedItem.savedAt);
  return json({ slugs: rows.map((r) => r.slug) });
}

/** Replaces the saved list with the one on this device (the device merges first, see components/AccountSync.tsx). */
export async function PUT(req: Request) {
  if (!accountsEnabled) return off();
  const user = await currentUser(req);
  if (!user) return signInFirst();
  const parsed = z.object({ slugs: z.array(z.string().max(80)).max(200) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ message: "That list doesn't look right." }, 400);
  const slugs = [...new Set(parsed.data.slugs)].filter((s) => getProduct(s));
  const db = await getDb();
  await db.delete(savedItem).where(slugs.length ? and(eq(savedItem.userId, user.id), notInArray(savedItem.slug, slugs)) : eq(savedItem.userId, user.id));
  if (slugs.length) await db.insert(savedItem).values(slugs.map((slug) => ({ userId: user.id, slug }))).onConflictDoNothing();
  return json({ slugs });
}
