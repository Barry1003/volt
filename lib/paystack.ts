import "server-only";

const SECRET = process.env.PAYSTACK_SECRET_KEY ?? "";

/** true when a Paystack secret key is configured; false keeps the shop in offline/demo mode. */
export const paystackEnabled = SECRET.length > 0;

const PAYSTACK = "https://api.paystack.co";

function headers() {
  return {
    Authorization: `Bearer ${SECRET}`,
    "Content-Type": "application/json",
  } as const;
}

// ---------------------------------------------------------------------------
// Initialize a transaction — Paystack returns an authorization_url the
// customer is redirected to.
// ---------------------------------------------------------------------------

export type InitResult = {
  authorization_url: string;
  access_code: string;
  reference: string;
};

/**
 * Start a Paystack transaction.
 * @param amount  Total in **kobo** (naira x 100).
 * @param email   Customer email — Paystack requires it.
 * @param reference  Unique ref; we use the order id (VLT-XXXX).
 * @param callbackUrl  Where Paystack redirects after payment.
 * @param metadata  Extra info attached to the transaction.
 * @param channels  Payment channels to offer (e.g. ["bank_transfer"]).
 */
export async function initializeTransaction(opts: {
  amount: number;
  email: string;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
  channels?: string[];
}): Promise<InitResult> {
  const res = await fetch(`${PAYSTACK}/transaction/initialize`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({
      amount: opts.amount,
      email: opts.email,
      reference: opts.reference,
      callback_url: opts.callbackUrl,
      metadata: opts.metadata,
      ...(opts.channels ? { channels: opts.channels } : {}),
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Paystack initialize failed (${res.status}): ${body}`);
  }
  const json = (await res.json()) as { status: boolean; data: InitResult };
  if (!json.status) throw new Error("Paystack initialize returned status false");
  return json.data;
}

// ---------------------------------------------------------------------------
// Verify a transaction by its reference.
// ---------------------------------------------------------------------------

export type VerifyResult = {
  status: string; // "success" | "failed" | "abandoned" etc.
  reference: string;
  amount: number; // kobo
  paid_at: string | null;
  channel: string;
  currency: string;
  metadata: Record<string, unknown> | null;
};

export async function verifyTransaction(reference: string): Promise<VerifyResult> {
  const res = await fetch(`${PAYSTACK}/transaction/verify/${encodeURIComponent(reference)}`, {
    method: "GET",
    headers: headers(),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Paystack verify failed (${res.status}): ${body}`);
  }
  const json = (await res.json()) as { status: boolean; data: VerifyResult };
  if (!json.status) throw new Error("Paystack verify returned status false");
  return json.data;
}

// ---------------------------------------------------------------------------
// Webhook signature validation (HMAC SHA-512).
// ---------------------------------------------------------------------------

export async function validSignature(body: string, signature: string): Promise<boolean> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(SECRET), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(body));
  const hex = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex === signature;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Convert a naira integer (e.g. 1_250_000) to kobo for Paystack. */
export function nairaToKobo(naira: number): number {
  return naira * 100;
}

/** The callback URL Paystack redirects the customer to after payment. */
export function callbackUrl(): string {
  const base = process.env.PAYSTACK_CALLBACK_URL || `${process.env.BETTER_AUTH_URL ?? ""}/api/payments/verify`;
  return base;
}
