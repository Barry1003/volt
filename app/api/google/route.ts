import { accountsEnabled } from "@/db";
import { startNeonGoogle } from "@/lib/neon-google";

/** Starts "Continue with Google" through Neon Auth: answers with Google's sign-in URL (see lib/neon-google.ts). */
export async function POST(req: Request) {
  if (!accountsEnabled) return Response.json({ message: "Accounts aren't switched on yet." }, { status: 503 });
  const body = (await req.json().catch(() => ({}))) as { next?: string };
  // Only same-site paths, so ?next= can't send someone to another website after sign-in.
  const next = body.next?.startsWith("/") && !body.next.startsWith("//") ? body.next : "/account";
  const r = await startNeonGoogle(req, next);
  if (!r.ok) return Response.json({ message: "Google sign-in didn't start." }, { status: r.status === 404 ? 404 : 502 });
  const res = Response.json({ url: r.url }, { headers: { "cache-control": "no-store" } });
  for (const c of r.cookies) res.headers.append("set-cookie", c);
  return res;
}
