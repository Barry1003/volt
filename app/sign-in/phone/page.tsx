import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/AuthPage";

export const metadata: Metadata = { title: "Sign in with phone · volt." };
export default function SignInPhonePage() { return <AuthPage kind="phone" />; }
