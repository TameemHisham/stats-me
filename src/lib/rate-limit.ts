import "server-only";

/**
 * Fixed-window limiter guarding the one endpoint that spends money.
 *
 * In-process only: it resets on restart and does not coordinate across
 * instances. That is sufficient for the intended single-user local setup, and
 * is NOT sufficient protection for a publicly reachable deployment — put real
 * auth in front of the API before exposing it. See README § Deploying.
 */
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 10;

const hits = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  const record = hits.get(key);

  if (!record || now >= record.resetAt) {
    hits.set(key, { count: 1, resetAt: now + WINDOW_MS });
    if (hits.size > 1000) {
      for (const [k, v] of hits) if (now >= v.resetAt) hits.delete(k);
    }
    return { ok: true, retryAfter: 0 };
  }

  if (record.count >= MAX_REQUESTS) {
    return { ok: false, retryAfter: Math.ceil((record.resetAt - now) / 1000) };
  }

  record.count += 1;
  return { ok: true, retryAfter: 0 };
}

export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "local";
}
