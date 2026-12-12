import { z } from "zod";
import { accountsEnabled, getDb } from "@/db";
import { getCatalogue } from "@/lib/catalogue";
import { currentUser, json, off } from "@/lib/session-server";

const signInFirst = () => json({ message: "Sign in to keep saved items." }, 401);

/** The signed-in customer's saved products. */
export async function GET(req: Request) {
  if (!accountsEnabled) return off();
  const user = await currentUser(req);
  if (!user) return signInFirst();
  const db = await getDb();
  const rows = await db.savedItem.findMany({ where: { userId: user.id }, select: { slug: true }, orderBy: { savedAt: "asc" } });
  return json({ slugs: rows.map((r) => r.slug) });
}

/** Replaces the saved list with the one on this device (the device merges first, see components/AccountSync.tsx). */
export async function PUT(req: Request) {
  if (!accountsEnabled) return off();
  const user = await currentUser(req);
  if (!user) return signInFirst();
  const parsed = z.object({ slugs: z.array(z.string().max(80)).max(200) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ message: "That list doesn't look right." }, 400);
  const known = new Set((await getCatalogue()).map((p) => p.slug));
  const slugs = [...new Set(parsed.data.slugs)].filter((s) => known.has(s));
  const db = await getDb();
  await db.$transaction([
    db.savedItem.deleteMany({ where: { userId: user.id, slug: { notIn: slugs } } }),
    db.savedItem.createMany({ data: slugs.map((slug) => ({ userId: user.id, slug })), skipDuplicates: true }),
  ]);
  return json({ slugs });
}
