import { getSessionCookie } from "better-auth/cookies";
import { NextRequest, NextResponse } from "next/server";

/**
 * Sends visitors with no session to sign in before /account or /console.
 * It only looks for the cookie: pages and actions check the session and role themselves.
 */
export function proxy(req: NextRequest) {
  if (getSessionCookie(req)) return NextResponse.next();
  const to = new URL("/sign-in", req.url);
  to.searchParams.set("next", req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.redirect(to);
}

export const config = { matcher: ["/account/:path*", "/console/:path*"] };
