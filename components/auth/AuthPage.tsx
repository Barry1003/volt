import { Suspense } from "react";
import { connection } from "next/server";
import { accountsEnabled } from "@/db";
import { emailSignInEnabled, googleMode, usesDemoCode, usesEmailDemoCode } from "@/lib/auth-server";
import { AuthFlow, type AuthKind } from "./AuthFlow";

export async function AuthPage({ kind }: { kind: AuthKind }) {
  if (accountsEnabled) await connection();
  return <Suspense fallback={<main className="min-h-screen bg-ground" />}>
    <AuthFlow kind={kind} enabled={accountsEnabled} emailEnabled={emailSignInEnabled()} google={accountsEnabled ? googleMode() : null} demoCode={usesDemoCode()} emailDemoCode={usesEmailDemoCode()} />
  </Suspense>;
}
