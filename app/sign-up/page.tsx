import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/AuthPage";

export const metadata: Metadata = { title: "Create account · volt." };

export default async function SignUpPage() {
  return <AuthPage kind="signup" />;
}
