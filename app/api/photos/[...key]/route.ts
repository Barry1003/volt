import { getPhoto } from "@/lib/photos";
import { isPhotoKey } from "@/lib/photo-rules";

/** Serves a product photo from storage. Keys are new on every upload, so a photo can be cached for good. */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  if (!isPhotoKey(key)) return new Response("Not found", { status: 404 });
  const photo = await getPhoto(key);
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(photo.body as BodyInit, {
    headers: {
      "Content-Type": photo.type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
