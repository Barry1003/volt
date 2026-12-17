import "server-only";

const hits = new Map<string, { count: number; reset: number }>();

const WINDOW_MS = 60_000;
const CLEANUP_INTERVAL = 5 * 60_000;

let lastCleanup = Date.now();

function cleanup() {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL) return;
  lastCleanup = now;
  for (const [k, v] of hits) {
    if (v.reset < now) hits.delete(k);
  }
}

/**
 * In-memory sliding-window rate limiter. Returns null if allowed, or a Response if blocked.
 * `limit` is max requests per 60-second window per IP+path.
 */
export function rateLimit(req: Request, limit: number): Response | null {
  cleanup();

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";
  const url = new URL(req.url);
  const key = `${ip}:${url.pathname}`;
  const now = Date.now();

  const entry = hits.get(key);
  if (!entry || entry.reset < now) {
    hits.set(key, { count: 1, reset: now + WINDOW_MS });
    return null;
  }

  entry.count++;
  if (entry.count > limit) {
    const retryAfter = Math.ceil((entry.reset - now) / 1000);
    return Response.json(
      { message: "Too many requests. Try again shortly." },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfter) },
      },
    );
  }

  return null;
}
