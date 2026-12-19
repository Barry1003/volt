import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/AuthPage";

export const metadata: Metadata = { title: "Sign in with a code · volt." };
export default function SignInCodePage() { return <AuthPage kind="code" />; }
