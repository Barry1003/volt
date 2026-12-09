import type { Metadata } from "next";
import { connection } from "next/server";
import { accountsEnabled } from "@/db";
import { googleEnabled, usesDemoCode } from "@/lib/auth-server";
import { SignInForm } from "./SignInForm";

export const metadata: Metadata = { title: "Sign in · volt." };

export default async function SignInPage() {
  // Per request, so Google keys added in Vercel show the button without a rebuild.
  if (accountsEnabled) await connection();
  return <SignInForm enabled={accountsEnabled} demoCode={usesDemoCode()} google={accountsEnabled && googleEnabled()} />;
}
