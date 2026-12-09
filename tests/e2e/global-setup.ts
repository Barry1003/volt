/**
 * Next 16.2's image optimizer (seen up to 16.2.12, `next start` only) has a cold-start bug: if the very first
 * /_next/image request after the server starts is aborted, every later request for that same image hangs.
 * Tests leave pages while images are still loading, so one request finishes here before any test runs.
 * Reproduce: start a fresh server, `curl --max-time 0.01` an image URL, then curl it again.
 */
export default async function globalSetup() {
  const url = "http://localhost:3100/_next/image?url=%2Fproducts%2Fmacbook-pro-14-m3.webp&w=64&q=75";
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Image optimizer warm-up failed: ${res.status}`);
  await res.arrayBuffer();
}
