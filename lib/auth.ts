"use client";

import { persisted } from "./persisted";
import { isNigerianPhone, toE164 } from "./validate";

/**
 * Sign-in with a phone number and a one-time code.
 *
 * Until the backend lands (Phase 2), this runs in the browser: no SMS is sent, the code is always
 * DEMO_CODE, and the session is kept in localStorage. The pages only use sendCode, verifyCode,
 * updateName, signOut and useSession, so swapping in the real auth client changes this file alone.
 */
export type Role = "customer" | "staff";
export type User = { id: string; phone: string; name: string; role: Role };
export type Session = { user: User; since: string };

export const DEMO_CODE = "123456";
export const CODE_LENGTH = 6;
export const RESEND_AFTER_S = 30;

const sessionStore = persisted<Session | null>("volt.session.v1", null);
/** Stand-in for the users table: people who signed in on this browser before, by phone. */
const NO_USERS: Record<string, User> = {};
const userStore = persisted<Record<string, User>>("volt.users.v1", NO_USERS);
export const useSession = () => sessionStore.use();

type Result = { ok: true } | { ok: false; error: string };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function sendCode(phone: string): Promise<Result> {
  await wait(500);
  if (!isNigerianPhone(phone)) return { ok: false, error: "Enter an 11-digit phone number, like 0803 412 5590." };
  return { ok: true };
}

export async function verifyCode(phone: string, code: string): Promise<Result & { isNew?: boolean }> {
  await wait(500);
  if (code !== DEMO_CODE) return { ok: false, error: "That code isn’t right. Check the text and try again." };
  const e164 = toE164(phone);
  const user = userStore.get()[e164] ?? { id: `u_${e164.slice(-6)}`, phone: e164, name: "", role: "customer" };
  userStore.set((all) => ({ ...all, [e164]: user }));
  sessionStore.set({ user, since: new Date().toISOString() });
  return { ok: true, isNew: !user.name };
}

export function updateName(name: string) {
  const s = sessionStore.get();
  if (!s) return;
  const user = { ...s.user, name: name.trim() };
  userStore.set((all) => ({ ...all, [user.phone]: user }));
  sessionStore.set({ ...s, user });
}

export function signOut() {
  sessionStore.set(null);
}

/** Only same-site paths, so ?next= can't send someone to another website after sign-in. */
export function safeNext(next: string | null | undefined, fallback = "/account") {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}
