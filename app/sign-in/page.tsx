import type { Metadata } from "next";
import { accountsEnabled } from "@/db";
import { usesDemoCode } from "@/lib/auth-server";
import { SignInForm } from "./SignInForm";

export const metadata: Metadata = { title: "Sign in · volt." };

export default function SignInPage() {
  return <SignInForm enabled={accountsEnabled} demoCode={usesDemoCode()} />;
}
