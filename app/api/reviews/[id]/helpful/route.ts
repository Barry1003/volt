import { getDb } from "@/db";
import { json } from "@/lib/session-server";

/** Increment the helpful count on a review. Simple, no auth required. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await getDb();
  try {
    const review = await db.review.update({
      where: { id },
      data: { helpful: { increment: 1 } },
      select: { id: true, helpful: true },
    });
    return json({ helpful: review.helpful });
  } catch {
    return json({ message: "Review not found." }, 404);
  }
}
