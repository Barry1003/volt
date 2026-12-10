import "server-only";
import { createHash } from "node:crypto";
import { createNeonAuth } from "@neon/auth/next/server";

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

/** Asks Neon for Google's sign-in page. Run inside a route handler: Neon's SDK sets its cookies on the response. */
export async function startNeonGoogle(req: Request, next: string): Promise<NeonResult<string>> {
  if (!neonAuthUrl) return { ok: false, status: 404, message: "NEON_AUTH_BASE_URL isn't set." };
  const origin = new URL(req.url).origin;
  const back = new URL(CALLBACK_PATH, origin);
  back.searchParams.set("next", next);
  const failed = new URL("/sign-in", origin);
  failed.searchParams.set("error", "google");
  failed.searchParams.set("next", next);

  try {
    const { data, error } = await getNeon().signIn.social({
      provider: "google",
      callbackURL: back.toString(),
      errorCallbackURL: failed.toString(),
      disableRedirect: true,
    });
    const url = (data as { url?: string } | null)?.url;
    if (error || !url) {
      const e = error as { status?: number; message?: string; code?: string } | null;
      const message = e?.message || "Neon answered without a Google URL.";
      console.error(`[neon-google] sign-in/social failed (${e?.status ?? "?"}) from ${origin}: ${message}`);
      return { ok: false, status: e?.status ?? 502, message };
    }
    return { ok: true, value: url };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error(`[neon-google] couldn't reach Neon Auth at ${neonAuthUrl}: ${message}`);
    return { ok: false, status: 502, message: `Couldn't reach Neon Auth: ${message}` };
  }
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
