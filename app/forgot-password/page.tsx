import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/AuthPage";

export const metadata: Metadata = { title: "Reset password · volt." };
export default function ForgotPasswordPage() { return <AuthPage kind="forgot" />; }
