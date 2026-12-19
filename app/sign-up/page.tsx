import type { Metadata } from "next";
import { connection } from "next/server";
import { accountsEnabled } from "@/db";
import { emailSignInEnabled, googleMode, usesDemoCode, usesEmailDemoCode } from "@/lib/auth-server";
import { SignInForm } from "../sign-in/SignInForm";

export const metadata: Metadata = { title: "Create account · volt." };

export default async function SignUpPage() {
  if (accountsEnabled) await connection();
  return <SignInForm initialMode="signup" enabled={accountsEnabled} demoCode={usesDemoCode()} emailDemoCode={usesEmailDemoCode()} emailEnabled={emailSignInEnabled()} google={accountsEnabled ? googleMode() : null} />;
}
