import "server-only";

/**
 * SMS delivery via Termii (https://developers.termii.com/).
 *
 * When TERMII_API_KEY is not set, `smsEnabled` is false and the auth layer
 * falls back to the demo code (see lib/auth-server.ts).
 */

const apiKey = process.env.TERMII_API_KEY ?? "";

/** True when the Termii API key is configured and SMS can be sent. */
export const smsEnabled = apiKey.length > 0;

/**
 * Send a plain-text SMS to a phone number in E.164 format (+234...).
 * Throws on network or API errors so the caller can surface a failure.
 */
export async function sendSms(to: string, message: string) {
  if (!smsEnabled) {
    throw new Error("sendSms called but TERMII_API_KEY is not set.");
  }

  const body = {
    to,
    from: "volt.",
    sms: message,
    type: "plain",
    channel: "generic",
    api_key: apiKey,
  };

  const res = await fetch("https://v2.api.termii.com/api/sms/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "(unreadable body)");
    console.error(`[sms] Termii ${res.status}: ${text}`);
    throw new Error(`SMS delivery failed (${res.status})`);
  }

  if (process.env.NODE_ENV !== "production") {
    console.log(`[sms] sent to ${to}`);
  }
}
