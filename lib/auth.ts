"use client";

import { emailOTPClient, inferAdditionalFields, phoneNumberClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { toE164 } from "./validate";

/**
 * Passwordless sign-in with email or phone (Better Auth; server in lib/auth-server.ts).
 * Pages use only what this file exports, so the auth library stays in one place.
 */
export const authClient = createAuthClient({
  plugins: [emailOTPClient(), phoneNumberClient(), inferAdditionalFields({ user: { role: { type: "string", input: false } } })],
});

export type Role = "customer" | "staff";
export const CODE_LENGTH = 6;
export const RESEND_AFTER_S = 30;

type Result = { ok: true } | { ok: false; error: string };

const message = (e: { message?: string; status?: number } | null | undefined, fallback: string) =>
  e?.status === 503 ? "Accounts aren’t switched on yet. You can still shop and check out." : e?.status === 429 ? "Too many tries. Wait a minute, then try again." : fallback;

export async function sendCode(phone: string): Promise<Result> {
  const { error } = await authClient.phoneNumber.sendOtp({ phoneNumber: toE164(phone) });
  return error ? { ok: false, error: message(error, "We couldn’t send a code to that number. Check it and try again.") } : { ok: true };
}

export async function verifyCode(phone: string, code: string): Promise<Result & { isNew?: boolean }> {
  const { data, error } = await authClient.phoneNumber.verify({ phoneNumber: toE164(phone), code });
  if (error) return { ok: false, error: message(error, "That code isn’t right. Check the text and try again.") };
  return { ok: true, isNew: !data?.user?.name };
}

export async function sendEmailCode(email: string): Promise<Result> {
  const { error } = await authClient.emailOtp.sendVerificationOtp({ email: email.trim().toLowerCase(), type: "sign-in" });
  return error ? { ok: false, error: message(error, "We couldn’t send a code to that email. Check the address and try again.") } : { ok: true };
}

export async function verifyEmailCode(email: string, otp: string, name?: string): Promise<Result & { isNew?: boolean }> {
  const { data, error } = await authClient.signIn.emailOtp({ email: email.trim().toLowerCase(), otp, ...(name?.trim() ? { name: name.trim() } : {}) });
  if (error) return { ok: false, error: message(error, "That code isn’t right or has expired. Check the email and try again.") };
  return { ok: true, isNew: !data?.user?.name };
}

export async function signUpWithPassword(email: string, name: string, password: string): Promise<Result> {
  const { error } = await authClient.signUp.email({ email: email.trim().toLowerCase(), name: name.trim(), password });
  return error ? { ok: false, error: message(error, "We couldn’t create your account. Check your details and try again.") } : { ok: true };
}

export async function sendEmailVerificationCode(email: string): Promise<Result> {
  const { error } = await authClient.emailOtp.sendVerificationOtp({ email: email.trim().toLowerCase(), type: "email-verification" });
  return error ? { ok: false, error: message(error, "We couldn’t send your verification code. Try again.") } : { ok: true };
}

export async function verifyEmailVerificationCode(email: string, otp: string): Promise<Result> {
  const { error } = await authClient.emailOtp.verifyEmail({ email: email.trim().toLowerCase(), otp });
  return error ? { ok: false, error: message(error, "That code isn’t right or has expired. Check your email and try again.") } : { ok: true };
}

export async function signInWithPassword(email: string, password: string): Promise<Result & { needsVerification?: boolean }> {
  const { error } = await authClient.signIn.email({ email: email.trim().toLowerCase(), password });
  if (error?.status === 403) return { ok: false, error: "Your email needs verification. Enter the code we emailed you.", needsVerification: true };
  return error ? { ok: false, error: message(error, "The email or password isn’t right. Try again, or sign in with a code.") } : { ok: true };
}

/** Always report the same next step for an unknown address, so recovery does not reveal accounts. */
export async function requestPasswordReset(email: string): Promise<Result> {
  const { error } = await authClient.emailOtp.requestPasswordReset({ email: email.trim().toLowerCase() });
  return error ? { ok: false, error: message(error, "We couldn’t start password recovery. Please try again.") } : { ok: true };
}

export async function resetPasswordWithCode(email: string, otp: string, password: string): Promise<Result> {
  const { error } = await authClient.emailOtp.resetPassword({ email: email.trim().toLowerCase(), otp, password });
  return error ? { ok: false, error: message(error, "That code isn’t right or has expired. Check your email and try again.") } : { ok: true };
}

/**
 * Leaves for Google's account picker; Google sends the person back to `next` once signed in.
 * mode "neon": through Neon Auth (app/api/google); "own": Better Auth's own Google provider.
 */
export async function signInWithGoogle(next: string, mode: "neon" | "own" = "own"): Promise<Result> {
  if (mode === "neon") {
    const fail = "Google sign-in didn’t start. Try again, or use email or phone.";
    try {
      const res = await fetch("/api/google", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ next }) });
      const data = (await res.json().catch(() => null)) as { url?: string; message?: string } | null;
      // Neon's reason is shown under the button so a setup problem (like a domain not trusted in Neon) is visible.
      if (!res.ok || !data?.url) return { ok: false, error: res.status === 503 ? message({ status: 503 }, fail) : data?.message ? `${fail} (${data.message})` : fail };
      window.location.href = data.url;
      return { ok: true };
    } catch {
      return { ok: false, error: fail };
    }
  }
  const { error } = await authClient.signIn.social({ provider: "google", callbackURL: next, errorCallbackURL: `/sign-in?error=google&next=${encodeURIComponent(next)}` });
  return error ? { ok: false, error: message(error, "Google sign-in didn’t start. Try again, or use email or phone.") } : { ok: true };
}

export async function updateName(name: string): Promise<Result> {
  const { error } = await authClient.updateUser({ name: name.trim() });
  return error ? { ok: false, error: message(error, "We couldn’t save your name. Try again.") } : { ok: true };
}

export const signOut = () => authClient.signOut();

/** `email` is empty for phone sign-ups (they get a placeholder address that is never shown). */
export type User = { id: string; name: string; phone: string; email: string; role: Role };

/** The signed-in user, or null. `pending` is true until the first answer from the server. */
export function useSession(): { user: User | null; pending: boolean } {
  const { data, isPending } = authClient.useSession();
  const u = data?.user as { id: string; name: string; email?: string; phoneNumber?: string | null; role?: string } | undefined;
  return {
    pending: isPending,
    user: u ? { id: u.id, name: u.name, phone: u.phoneNumber ?? "", email: u.email && !u.email.endsWith(".invalid") ? u.email : "", role: u.role === "staff" ? "staff" : "customer" } : null,
  };
}

/** Only same-site paths, so ?next= can't send someone to another website after sign-in. */
export function safeNext(next: string | null | undefined, fallback = "/account") {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}
