import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { phoneNumber } from "better-auth/plugins/phone-number";
import { getDb } from "@/db";
import { isNigerianPhone, toE164 } from "./validate";

/**
 * Phone codes.
 * - AUTH_DEMO_CODE set, and not the production site: that code always works and no text is sent
 *   (local dev, CI and Vercel previews until SMS is set up in Phase 4).
 * - Otherwise a real 6-digit code is generated and sent with sendSms.
 */
const demoCode = process.env.VERCEL_ENV === "production" ? undefined : (process.env.AUTH_DEMO_CODE ?? (process.env.VERCEL ? undefined : "123456"));

async function sendSms(to: string, text: string) {
  // Phase 4 wires a Nigerian SMS provider here (Termii). Until then, real codes only go to the server log in development.
  if (process.env.NODE_ENV !== "production") {
    console.log(`[sms] to ${to}: ${text}`);
    return;
  }
  throw new Error("Texts aren't set up yet: set AUTH_DEMO_CODE on previews, or add the SMS provider.");
}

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

/** Google sign-in is offered only once both keys are set (see README, "Google sign-in"). */
const google =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET }
    : null;
export const googleEnabled = () => !!google;

const baseURL =
  process.env.BETTER_AUTH_URL ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : `http://localhost:${process.env.PORT ?? 3000}`);

async function create() {
  const db = await getDb();
  return betterAuth({
    baseURL,
    // Required in production; the fallback only ever runs locally and in CI.
    secret: process.env.BETTER_AUTH_SECRET ?? (process.env.VERCEL ? undefined : "volt-local-development-secret-not-for-production"),
    trustedOrigins: process.env.VERCEL_BRANCH_URL ? [`https://${process.env.VERCEL_BRANCH_URL}`] : [],
    database: prismaAdapter(db, { provider: "postgresql" }),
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
      nextCookies(),
    ],
  });
}

export type Auth = Awaited<ReturnType<typeof create>>;
let auth: Promise<Auth> | null = null;
export const getAuth = () => (auth ??= create());

/** Whether the server will show the demo code hint on the sign-in page. */
export const usesDemoCode = () => demoCode;
