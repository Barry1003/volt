import { accountsEnabled } from "@/db";
import { startNeonGoogle } from "@/lib/neon-google";

/** Starts "Continue with Google" through Neon Auth: answers with Google's sign-in URL (see lib/neon-google.ts). */
export async function POST(req: Request) {
  if (!accountsEnabled) return Response.json({ message: "Accounts aren't switched on yet." }, { status: 503 });
  const body = (await req.json().catch(() => ({}))) as { next?: string };
  // Only same-site paths, so ?next= can't send someone to another website after sign-in.
  const next = body.next?.startsWith("/") && !body.next.startsWith("//") ? body.next : "/account";
  const r = await startNeonGoogle(req, next);
  // Neon's own reason is passed on, so the sign-in page can say what to fix (e.g. a domain not trusted in Neon).
  if (!r.ok) return Response.json({ message: r.message }, { status: r.status === 404 ? 404 : 502 });
  return Response.json({ url: r.value }, { headers: { "cache-control": "no-store" } });
}
