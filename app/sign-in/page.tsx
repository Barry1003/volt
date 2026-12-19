import type { Metadata } from "next";
import { connection } from "next/server";
import { accountsEnabled } from "@/db";
import { emailSignInEnabled, googleMode, usesDemoCode, usesEmailDemoCode } from "@/lib/auth-server";
import { SignInForm } from "./SignInForm";

export const metadata: Metadata = { title: "Sign in · volt." };

export default async function SignInPage() {
  // Per request, so Google keys added in Vercel show the button without a rebuild.
  if (accountsEnabled) await connection();
  const google = accountsEnabled ? googleMode() : null;
  if (process.env.VERCEL && !google) {
    console.warn(
      accountsEnabled
        ? "[sign-in] No \"Continue with Google\" button: set NEON_AUTH_BASE_URL (Neon → Settings → Better Auth → Auth URL), or GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, then redeploy."
        : "[sign-in] Accounts are off: set DATABASE_URL, then redeploy.",
    );
  }
  return <SignInForm enabled={accountsEnabled} demoCode={usesDemoCode()} emailDemoCode={usesEmailDemoCode()} emailEnabled={emailSignInEnabled()} google={google} />;
}
