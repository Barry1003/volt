import "server-only";
import { Resend } from "resend";

const apiKey = process.env.RESEND_API_KEY ?? "";
export const emailEnabled = apiKey.length > 0;

const from = process.env.EMAIL_FROM ?? "volt. <orders@voltt.store>";

const resend = emailEnabled ? new Resend(apiKey) : null;

export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {
  if (!resend) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`[email] would send to ${to}: ${subject}`);
    }
    return;
  }

  const { error } = await resend.emails.send({ from, to, subject, html });
  if (error) {
    console.error("[email] Resend error:", error);
    throw new Error(`Email delivery failed: ${error.message}`);
  }
}
