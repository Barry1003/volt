import "server-only";
import { handleAuthRequest, parseSetCookies, serializeSetCookie } from "@neon/auth/server";

/**
 * "Continue with Google" through Neon Auth (Neon's hosted Better Auth), so the store needs no Google keys of
 * its own: Neon's shared Google app is used until you add your own in the Neon console.
 *
 * Neon only does the Google part. The person still gets a volt. account and session from lib/auth-server.ts,
 * so phone sign-in, roles and the console work exactly as before:
 * 1. startNeonGoogle asks Neon for Google's sign-in URL and passes on Neon's one-time challenge cookie.
 * 2. Google → Neon → back to /api/auth/neon-google/callback with ?neon_auth_session_verifier=…
 * 3. readNeonGoogleUser trades the verifier (+ challenge cookie) for Neon's session, which carries the email.
 *    The callback (in lib/auth-server.ts) then signs the person in to volt. and Neon's session is dropped.
 *
 * Set NEON_AUTH_BASE_URL (Neon console → Settings → Better Auth → Auth URL) and add the site to the trusted
 * domains there.
 */
export const neonAuthUrl = process.env.NEON_AUTH_BASE_URL?.trim().replace(/\/+$/, "") || null;

export const CALLBACK_PATH = "/api/auth/neon-google/callback";
const CHALLENGE_COOKIES = ["__Secure-neon-auth.session_challenge", "__Secure-neon-auth.session_challange"];

/** Re-issues Neon's cookies for this site: first-party, Lax, Secure, never partitioned. */
function ownCookies(res: Response): string[] {
  const out: string[] = [];
  for (const header of res.headers.getSetCookie()) {
    for (const c of parseSetCookies(header)) {
      c.partitioned = undefined;
      c.domain = undefined;
      c.sameSite = "lax";
      c.secure = true;
      out.push(serializeSetCookie(c));
    }
  }
  return out;
}

/** Asks Neon for Google's sign-in page. Returns its URL plus cookies to set, or an error status. */
export async function startNeonGoogle(req: Request, next: string) {
  if (!neonAuthUrl) return { ok: false as const, status: 404 };
  const origin = new URL(req.url).origin;
  const back = new URL(CALLBACK_PATH, origin);
  back.searchParams.set("next", next);
  const failed = new URL("/sign-in", origin);
  failed.searchParams.set("error", "google");
  failed.searchParams.set("next", next);

  const upstream = new Request(origin, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin,
      "user-agent": req.headers.get("user-agent") ?? "",
      cookie: req.headers.get("cookie") ?? "",
    },
    body: JSON.stringify({ provider: "google", callbackURL: back.toString(), errorCallbackURL: failed.toString() }),
  });
  const res = await handleAuthRequest(neonAuthUrl, upstream, "sign-in/social");
  const data = (await res.json().catch(() => null)) as { url?: string; message?: string } | null;
  if (!res.ok || !data?.url) {
    console.error("[neon-google] sign-in/social failed", res.status, data?.message ?? "");
    return { ok: false as const, status: res.status || 502 };
  }
  return { ok: true as const, url: data.url, cookies: ownCookies(res) };
}

export type NeonGoogleUser = { email: string; name: string; image: string | null; emailVerified: boolean };

/** After Google: the verified Google account Neon signed in, or null if the hand-off didn't check out. */
export async function readNeonGoogleUser(req: Request): Promise<NeonGoogleUser | null> {
  if (!neonAuthUrl) return null;
  const url = new URL(req.url);
  if (!url.searchParams.get("neon_auth_session_verifier")) return null;
  // Only the verifier goes upstream, not ?next=.
  const upstreamUrl = new URL(url.origin);
  upstreamUrl.searchParams.set("neon_auth_session_verifier", url.searchParams.get("neon_auth_session_verifier")!);
  const headers = new Headers(req.headers);
  headers.set("origin", url.origin);
  const res = await handleAuthRequest(neonAuthUrl, new Request(upstreamUrl, { method: "GET", headers }), "get-session");
  if (!res.ok) {
    console.error("[neon-google] get-session failed", res.status);
    return null;
  }
  const data = (await res.json().catch(() => null)) as { user?: { email?: string; name?: string; image?: string | null; emailVerified?: boolean } } | null;
  const u = data?.user;
  if (!u?.email) return null;
  return { email: u.email.trim().toLowerCase(), name: u.name?.trim() ?? "", image: u.image ?? null, emailVerified: !!u.emailVerified };
}

/** Cookie names to clear once the hand-off is done. */
export const neonChallengeCookies = CHALLENGE_COOKIES;
