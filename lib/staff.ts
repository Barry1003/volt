import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { headers } from "next/headers";
import { accountsEnabled } from "@/db";
import { getAuth } from "./auth-server";

export type StaffUser = { id: string; name: string; phone: string };

/**
 * Who is asking, for console pages and actions. Every console read and write calls this:
 * proxy.ts only turns away visitors with no session cookie, it is not the lock.
 */
type StaffState = { state: "off" } | { state: "signed-out" } | { state: "not-staff"; name: string } | { state: "staff"; user: StaffUser };

/** Cached per request: the layout and the page both ask. */
export const staffState = cache(async (): Promise<StaffState> => {
  // Always per request, even when accounts are off, so console pages are never prerendered at build time.
  await connection();
  if (!accountsEnabled) return { state: "off" };
  const s = await (await getAuth()).api.getSession({ headers: await headers() });
  if (!s) return { state: "signed-out" };
  const u = s.user as typeof s.user & { role?: string; phoneNumber?: string | null };
  if (u.role !== "staff") return { state: "not-staff", name: u.name };
  return { state: "staff", user: { id: u.id, name: u.name, phone: u.phoneNumber ?? "" } };
});

/** For server actions: the staff member, or an error that stops the action. */
export async function requireStaff(): Promise<StaffUser> {
  const s = await staffState();
  if (s.state !== "staff") throw new Error("Only volt staff can do that.");
  return s.user;
}
