import "server-only";

const SECRET = process.env.DELIVERY_SECRET || "volt-dev-delivery-secret";

let _key: CryptoKey | null = null;
async function getKey(): Promise<CryptoKey> {
  if (_key) return _key;
  _key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
  return _key;
}

function toBase64Url(buf: ArrayBuffer): string {
  return Buffer.from(buf).toString("base64url");
}

/** Sign a delivery ID into a URL-safe token: `deliveryId.signature`. */
export async function signDeliveryToken(deliveryId: string): Promise<string> {
  const key = await getKey();
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(deliveryId));
  return `${deliveryId}.${toBase64Url(sig)}`;
}

/** Verify a token and return the delivery ID, or null if invalid. */
export async function verifyDeliveryToken(token: string): Promise<string | null> {
  const dot = token.lastIndexOf(".");
  if (dot < 1) return null;
  const deliveryId = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const key = await getKey();
  const expected = toBase64Url(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(deliveryId)),
  );
  if (sig !== expected) return null;
  return deliveryId;
}

/** Generate a random 4-digit delivery code. */
export function makeDeliveryCode(): string {
  const bytes = new Uint8Array(2);
  crypto.getRandomValues(bytes);
  const n = ((bytes[0] << 8) | bytes[1]) % 9000 + 1000;
  return String(n);
}
