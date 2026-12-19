import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/AuthPage";

export const metadata: Metadata = { title: "Verify your code · volt." };
export default function VerifyPage() { return <AuthPage kind="verify" />; }
