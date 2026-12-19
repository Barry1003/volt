import "server-only";
import { betterAuth, type BetterAuthPlugin } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { nextCookies } from "better-auth/next-js";
import * as z from "zod";
import { phoneNumber } from "better-auth/plugins/phone-number";
import { emailOTP } from "better-auth/plugins/email-otp";
import { getDb } from "@/db";
import { emailEnabled, sendEmail } from "./email";
import { neonAuthUrl, readNeonGoogleUser } from "./neon-google";
import { isNigerianPhone, toE164 } from "./validate";
import { sendSms, smsEnabled } from "./sms";

/**
 * Phone codes.
 * - Production with Termii configured: real 6-digit OTP sent via SMS.
 * - Otherwise (local dev, CI, previews, or Termii not configured): AUTH_DEMO_CODE
 *   (or the default 123456 locally) always works and no text is sent.
 */
const demoCode =
  process.env.VERCEL_ENV === "production" && smsEnabled
    ? undefined
    : (process.env.AUTH_DEMO_CODE ?? (process.env.VERCEL ? undefined : "123456"));

// Local preview only. A deployed site must have Resend configured to send email codes.
const emailDemoCode = !emailEnabled && !process.env.VERCEL && !process.env.DATABASE_URL ? "123456" : undefined;
export const usesEmailDemoCode = () => emailDemoCode;
export const emailSignInEnabled = () => emailEnabled || !!emailDemoCode;

/**
 * Phone numbers that become staff when they first sign in (comma-separated, any format).
 * Locally and in CI (no DATABASE_URL), 0800 000 0000 is staff so the console can be tried.
 * Staff already signed up are promoted with `npm run staff -- 0803 412 5590`.
 */
const staffPhones = new Set(
  (process.env.STAFF_PHONES ?? (process.env.DATABASE_URL || process.env.VERCEL ? "" : "08000000000"))
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)
    .map(toE164),
);
export const isStaffPhone = (e164: string | null | undefined) => !!e164 && staffPhones.has(e164);

/** Email addresses that become staff when they first sign in with Google (comma-separated). */
const staffEmails = new Set(
  (process.env.STAFF_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
);
export const isStaffEmail = (email: string | null | undefined) => !!email && staffEmails.has(email.trim().toLowerCase());

/**
 * Google sign-in (see README, "Google sign-in"):
 * - "neon": NEON_AUTH_BASE_URL is set. Neon Auth does the Google part, with Neon's shared keys or your own
 *   set in the Neon console (lib/neon-google.ts). No Google keys in Vercel.
 * - "own": GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set and Neon Auth isn't. Better Auth talks to Google directly.
 * - null: no "Continue with Google" button.
 */
const google =
  !neonAuthUrl && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET }
    : null;
export type GoogleMode = "neon" | "own" | null;
export const googleMode = (): GoogleMode => (neonAuthUrl ? "neon" : google ? "own" : null);

/** Finishes "Continue with Google" through Neon Auth: signs the Google account in to volt. (see lib/neon-google.ts). */
const neonGoogle = {
  id: "neon-google",
  endpoints: {
    neonGoogleCallback: createAuthEndpoint(
      "/neon-google/callback",
      { method: "GET", query: z.object({ next: z.string().optional(), neon_auth_session_verifier: z.string().optional() }) },
      async (ctx) => {
        const next = ctx.query.next?.startsWith("/") && !ctx.query.next.startsWith("//") ? ctx.query.next : "/account";
        const failed = `/sign-in?error=google&next=${encodeURIComponent(next)}`;

        const r = await readNeonGoogleUser(ctx.query.neon_auth_session_verifier);
        if (!r.ok) throw ctx.redirect(`${failed}&reason=${encodeURIComponent(r.message.slice(0, 160))}`);
        const g = r.value;
        if (!g.emailVerified) throw ctx.redirect(`${failed}&reason=${encodeURIComponent("Google didn't confirm this email address.")}`);

        const adapter = ctx.context.internalAdapter;
        let user = (await adapter.findUserByEmail(g.email))?.user;
        if (!user) {
          // databaseHooks.user.create makes listed STAFF_EMAILS staff.
          user = await adapter.createUser({ email: g.email, emailVerified: true, name: g.name, image: g.image }, { method: "neon-google" });
        } else if (isStaffEmail(g.email) && (user as { role?: string }).role !== "staff") {
          // Listed in STAFF_EMAILS after the account was made: promote on the next sign-in.
          user = (await adapter.updateUser(user.id, { role: "staff" })) ?? user;
        }
        if (!user) throw ctx.redirect(failed);

        const session = await adapter.createSession(user.id);
        if (!session) throw ctx.redirect(failed);
        await setSessionCookie(ctx, { session, user });
        throw ctx.redirect(next);
      },
    ),
  },
} satisfies BetterAuthPlugin;

/**
 * This site's own address. Only the origin of BETTER_AUTH_URL is used: a path in it would move every auth route
 * away from /api/auth (they would all 404). A Neon Auth URL put there by mistake is ignored; it belongs in
 * NEON_AUTH_BASE_URL.
 */
function siteURL() {
  const fallback = process.env.VERCEL_PROJECT_PRODUCTION_URL && process.env.VERCEL_ENV === "production"
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : `http://localhost:${process.env.PORT ?? 3000}`;
  const raw = process.env.BETTER_AUTH_URL?.trim();
  if (!raw) return fallback;
  try {
    const u = new URL(raw);
    if (/neon(auth)?\.|neon\.tech/.test(u.hostname)) {
      console.warn(`[auth] BETTER_AUTH_URL (${u.host}) is a Neon address, not this site: ignoring it. Put the Neon Auth URL in NEON_AUTH_BASE_URL and set BETTER_AUTH_URL to https://<your-domain>, or remove it.`);
      return fallback;
    }
    if (u.pathname !== "/") console.warn(`[auth] BETTER_AUTH_URL has a path (${u.pathname}); using only ${u.origin}.`);
    return u.origin;
  } catch {
    console.warn(`[auth] BETTER_AUTH_URL isn't a valid URL; using ${fallback}.`);
    return fallback;
  }
}
const baseURL = siteURL();

async function create() {
  const db = await getDb();
  return betterAuth({
    baseURL,
    // Always here, whatever BETTER_AUTH_URL says (app/api/auth/[...all]).
    basePath: "/api/auth",
    // Required in production; the fallback only ever runs locally and in CI.
    secret: process.env.BETTER_AUTH_SECRET ?? (process.env.VERCEL ? undefined : "volt-local-development-secret-not-for-production"),
    trustedOrigins: process.env.VERCEL_BRANCH_URL ? [`https://${process.env.VERCEL_BRANCH_URL}`] : [],
    database: prismaAdapter(db, { provider: "postgresql" }),
    emailAndPassword: { enabled: true, disableSignUp: !emailSignInEnabled(), requireEmailVerification: true },
    emailVerification: { sendOnSignUp: false, sendOnSignIn: emailSignInEnabled() },
    user: {
      additionalFields: {
        // Never settable from the client: staff are promoted by hand (see README, Phase 3).
        role: { type: "string", defaultValue: "customer", input: false },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (u) => {
            const staff = isStaffPhone((u as { phoneNumber?: string }).phoneNumber) || isStaffEmail(u.email);
            return { data: { ...u, role: staff ? "staff" : "customer" } };
          },
        },
      },
    },
    // Limits per IP: Better Auth's own 10 a minute on /phone-number/*, 100 a minute elsewhere. Counters live in the
    // database so every server instance sees them. Off for the in-memory database (local dev and CI), where
    // every test signs in from the same address.
    rateLimit: { enabled: !!process.env.DATABASE_URL, storage: "database", window: 60, max: 100 },
    ...(google ? { socialProviders: { google: { ...google, prompt: "select_account" as const } } } : {}),
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    plugins: [
      emailOTP({
        overrideDefaultEmailVerification: true,
        otpLength: 6,
        expiresIn: 10 * 60,
        allowedAttempts: 5,
        storeOTP: "hashed",
        ...(emailDemoCode ? { generateOTP: () => emailDemoCode } : {}),
        sendVerificationOTP: async ({ email, otp, type }) => {
          if (emailDemoCode) return;
          if (!emailEnabled) throw new Error("Email sign-in is not configured.");
          const purpose = type === "sign-in" ? "sign in or create your account" : type === "email-verification" ? "verify your email address" : type === "forget-password" ? "reset your password" : "confirm your email change";
          await sendEmail({
            to: email,
            subject: "Your volt. verification code",
            html: `<div style="font-family:Arial,sans-serif;color:#17211d;max-width:480px;margin:auto"><p style="font-size:22px;font-weight:700">volt.</p><h1 style="font-size:24px">Your verification code</h1><p>Enter this code to ${purpose}:</p><p style="font-size:32px;font-weight:700;letter-spacing:8px">${otp}</p><p>This code expires in 10 minutes. If you didn't request it, you can ignore this email.</p></div>`,
          });
        },
      }),
      phoneNumber({
        otpLength: 6,
        expiresIn: 10 * 60,
        allowedAttempts: 5,
        phoneNumberValidator: (p) => isNigerianPhone(p),
        sendOTP: async ({ phoneNumber, code }) => {
          if (demoCode) return;
          await sendSms(phoneNumber, `Your volt. code is ${code}. It expires in 10 minutes.`);
        },
        ...(demoCode ? { verifyOTP: ({ code }: { code: string }) => code === demoCode } : {}),
        signUpOnVerification: {
          // Better Auth needs an email for every user; phone sign-ups get a placeholder that is never mailed.
          getTempEmail: (p) => `${p.replace(/\D/g, "")}@phone.volt.invalid`,
          getTempName: () => "",
        },
      }),
      ...(neonAuthUrl ? [neonGoogle] : []),
      nextCookies(),
    ],
  });
}

export type Auth = Awaited<ReturnType<typeof create>>;
let auth: Promise<Auth> | null = null;
export const getAuth = () => (auth ??= create());

/** Whether the server will show the demo code hint on the sign-in page. */
export const usesDemoCode = () => demoCode;
