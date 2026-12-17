import { accountsEnabled, getDb } from "@/db";
import { getProduct } from "@/lib/data";
import { rateLimit } from "@/lib/rate-limit";
import { getReviews, isVerifiedPurchase, ReviewInput } from "@/lib/reviews";
import { currentUser, json, off } from "@/lib/session-server";

/** Fetch reviews for a product. Query: ?slug=xxx&skip=0&take=20 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const slug = url.searchParams.get("slug");
  if (!slug || !getProduct(slug)) return json({ message: "Unknown product." }, 400);
  const skip = Math.max(0, Number(url.searchParams.get("skip")) || 0);
  const take = Math.min(50, Math.max(1, Number(url.searchParams.get("take")) || 20));
  const data = await getReviews(slug, { take, skip });
  return json(data);
}

/** Submit a review. Requires auth. One review per user per product. */
export async function POST(req: Request) {
  const blocked = rateLimit(req, 5);
  if (blocked) return blocked;
  if (!accountsEnabled) return off();
  const user = await currentUser(req);
  if (!user) return json({ message: "Sign in to leave a review." }, 401);

  const parsed = ReviewInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ message: "Check your review and try again.", issues: parsed.error.issues.map((i) => i.path.join(".")) }, 400);
  const { slug, rating, title, body } = parsed.data;
  if (!getProduct(slug)) return json({ message: "Unknown product." }, 400);

  const db = await getDb();

  // One review per user per product.
  const existing = await db.review.findUnique({ where: { userId_slug: { userId: user.id, slug } } });
  if (existing) return json({ message: "You've already reviewed this product." }, 409);

  const verified = await isVerifiedPurchase(db, user.id, slug);

  const review = await db.review.create({
    data: {
      id: crypto.randomUUID(),
      slug,
      userId: user.id,
      userName: user.name || "Customer",
      rating,
      title,
      body,
      verified,
    },
  });

  return json({ review }, 201);
}
