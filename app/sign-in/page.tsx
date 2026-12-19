import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/AuthPage";

export const metadata: Metadata = { title: "Sign in · volt." };

export default async function SignInPage() {
  return <AuthPage kind="signin" />;
}
