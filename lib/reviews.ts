import "server-only";
import { z } from "zod";
import { getDb, type DB } from "@/db";

/** Zod schema for a review submission from the client. */
export const ReviewInput = z.object({
  slug: z.string().min(1).max(80),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(2000),
});
export type ReviewInput = z.infer<typeof ReviewInput>;

const EMPTY = { reviews: [] as never[], total: 0, average: 0, distribution: [0, 0, 0, 0, 0] as [number, number, number, number, number] };

function isTableMissing(e: unknown): boolean {
  return !!(e && typeof e === "object" && "code" in e && e.code === "P2021");
}

/** Fetches reviews for a product slug, newest first, with the aggregate stats. */
export async function getReviews(slug: string, { take = 20, skip = 0 }: { take?: number; skip?: number } = {}) {
  let db: DB;
  try { db = await getDb(); } catch { return EMPTY; }
  let reviews, total: number, agg;
  try {
    [reviews, total, agg] = await Promise.all([
      db.review.findMany({
        where: { slug },
        orderBy: [{ helpful: "desc" }, { createdAt: "desc" }],
        take,
        skip,
      }),
      db.review.count({ where: { slug } }),
      db.review.aggregate({ where: { slug }, _avg: { rating: true } }),
    ]);
  } catch (e: unknown) {
    if (isTableMissing(e)) return EMPTY;
    throw e;
  }

  const dist: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  if (total > 0) {
    try {
      const groups = await db.review.groupBy({ by: ["rating"], where: { slug }, _count: true });
      for (const g of groups) dist[g.rating - 1] = g._count;
    } catch (e: unknown) {
      if (!isTableMissing(e)) throw e;
    }
  }

  return { reviews, total, average: agg._avg.rating ?? 0, distribution: dist };
}

/** True when the user has at least one delivered order that includes this product slug. */
export async function isVerifiedPurchase(db: DB, userId: string, slug: string): Promise<boolean> {
  const order = await db.order.findFirst({
    where: {
      userId,
      status: "delivered",
    },
    select: { items: true },
  });
  if (!order) return false;
  // order.items is a JSON array of cart items; each has a `slug` field.
  const items = order.items as { slug: string }[];
  return Array.isArray(items) && items.some((i) => i.slug === slug);
}
