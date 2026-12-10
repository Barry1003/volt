import "server-only";
import { createHash } from "node:crypto";
import { createNeonAuth } from "@neon/auth/next/server";
import { parseSetCookies } from "@neon/auth/server";
import { cookies } from "next/headers";

/**
 * "Continue with Google" through Neon Auth (Neon's hosted Better Auth), so the store needs no Google keys of
 * its own: Neon's shared Google app is used until you add your own in the Neon console.
 *
 * Neon only does the Google part. The person still gets a volt. account and session from lib/auth-server.ts,
 * so phone sign-in, roles and the console work exactly as before:
 * 1. startNeonGoogle asks Neon for Google's sign-in URL; Neon's SDK sets its one-time challenge cookie.
 * 2. Google → Neon → back to /api/auth/neon-google/callback with ?neon_auth_session_verifier=…
 * 3. readNeonGoogleUser trades the verifier (+ challenge cookie) for Neon's session, which carries the email.
 *    The callback (in lib/auth-server.ts) then signs the person in to volt.
 *
 * Both calls go through Neon's own server SDK (@neon/auth), so the requests are exactly what Neon expects.
 * Set NEON_AUTH_BASE_URL (Neon console → Settings → Better Auth → Auth URL) and add the site to the trusted
 * domains there.
 */
export const neonAuthUrl = process.env.NEON_AUTH_BASE_URL?.trim().replace(/\/+$/, "") || null;

export const CALLBACK_PATH = "/api/auth/neon-google/callback";

// Neon's SDK signs a small session cache cookie with this (32+ characters). Derived from BETTER_AUTH_SECRET so
// there is no extra variable to set.
const cookieSecret = createHash("sha256")
  .update(`neon-auth:${process.env.BETTER_AUTH_SECRET ?? "volt-local-development-secret-not-for-production"}`)
  .digest("hex");

let neon: ReturnType<typeof createNeonAuth> | null = null;
const getNeon = () => (neon ??= createNeonAuth({ baseUrl: neonAuthUrl!, cookies: { secret: cookieSecret } }));

export type NeonResult<T> = { ok: true; value: T } | { ok: false; status: number; message: string };

const clientInfo = JSON.stringify({
  sdk: "@neon/auth",
  version: "0.8.2",
  runtime: "node",
  runtimeVersion: process.versions.node,
  platform: process.platform,
  arch: process.arch,
  framework: "next",
});

/**
 * Asks Neon for Google's sign-in page. The same request Neon's server SDK sends (headers included), made by
 * hand so Neon's own status and reason reach the logs and the page; the SDK replaces them with a generic
 * "Feature not available". Run inside a route handler: Neon's challenge cookie is set on the response.
 */
export async function startNeonGoogle(req: Request, next: string): Promise<NeonResult<string>> {
  if (!neonAuthUrl) return { ok: false, status: 404, message: "NEON_AUTH_BASE_URL isn't set." };
  const origin = new URL(req.url).origin;
  const back = new URL(CALLBACK_PATH, origin);
  back.searchParams.set("next", next);
  const failed = new URL("/sign-in", origin);
  failed.searchParams.set("error", "google");
  failed.searchParams.set("next", next);

  let res: Response;
  try {
    res = await fetch(`${neonAuthUrl}/sign-in/social`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin,
        "x-neon-auth-proxy": "nextjs",
        "x-neon-client-info": clientInfo,
        "user-agent": req.headers.get("user-agent") ?? "volt",
      },
      body: JSON.stringify({ provider: "google", callbackURL: back.toString(), errorCallbackURL: failed.toString(), disableRedirect: true }),
      cache: "no-store",
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error(`[neon-google] couldn't reach Neon Auth at ${neonAuthUrl}: ${message}`);
    return { ok: false, status: 502, message: `Couldn't reach Neon Auth at ${neonAuthUrl}` };
  }
  const text = await res.text();
  let data: { url?: string; message?: string; code?: string; error?: string } | null = null;
  try {
    data = JSON.parse(text);
  } catch {}
  if (!res.ok || !data?.url) {
    const reason = data?.message || data?.code || data?.error || text.slice(0, 120) || "no reason given";
    const message = `Neon Auth ${res.status}: ${reason}`;
    console.error(`[neon-google] POST ${neonAuthUrl}/sign-in/social from ${origin} → ${message}`);
    return { ok: false, status: res.status, message };
  }

  // Neon's one-time challenge cookie, kept on our own domain until Google sends the person back.
  const jar = await cookies();
  for (const header of res.headers.getSetCookie()) {
    for (const c of parseSetCookies(header)) {
      jar.set(c.name, c.value, { path: c.path ?? "/", httpOnly: c.httpOnly ?? true, secure: true, sameSite: "lax", maxAge: c.maxAge, expires: c.expires });
    }
  }
  return { ok: true, value: data.url };
}

export type NeonGoogleUser = { email: string; name: string; image: string | null; emailVerified: boolean };

/** After Google: the verified Google account Neon signed in, or why not. */
export async function readNeonGoogleUser(verifier: string | undefined): Promise<NeonResult<NeonGoogleUser>> {
  if (!neonAuthUrl) return { ok: false, status: 404, message: "NEON_AUTH_BASE_URL isn't set." };
  if (!verifier) return { ok: false, status: 400, message: "Neon sent no session verifier." };
  try {
    const { data, error } = await getNeon().getSession({ query: { neon_auth_session_verifier: verifier, disableCookieCache: "true" } as { disableCookieCache: string } });
    const u = (data as { user?: { email?: string; name?: string; image?: string | null; emailVerified?: boolean } } | null)?.user;
    if (error || !u?.email) {
      const e = error as { status?: number; message?: string } | null;
      const message = e?.message ?? "Neon returned no signed-in user.";
      console.error(`[neon-google] get-session failed (${e?.status ?? "?"}): ${message}`);
      return { ok: false, status: e?.status ?? 401, message };
    }
    return { ok: true, value: { email: u.email.trim().toLowerCase(), name: u.name?.trim() ?? "", image: u.image ?? null, emailVerified: !!u.emailVerified } };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error(`[neon-google] couldn't reach Neon Auth at ${neonAuthUrl}: ${message}`);
    return { ok: false, status: 502, message };
  }
}
