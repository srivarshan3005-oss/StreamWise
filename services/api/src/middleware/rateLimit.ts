import type { MiddlewareHandler } from "hono";
/**
 * Best-effort fixed-window limiter. State lives in memory of ONE Worker isolate, so it limits bursts per isolate and per client IP,
 * but it is NOT a global/strict limit: several isolates (or locations) each keep their own counters. A strict global limit needs a shared
 * store (e.g. Durable Objects or Cloudflare's rate-limiting rules), which this free-first project does not require.
 */
type Bucket = { count: number; reset: number };
const buckets = new Map<string, Bucket>();
const WINDOW_MS = 60_000, MAX_BUCKETS = 5000;
export const __resetRateLimit = () => buckets.clear();
export function rateLimitFor(name: string, limit: number): MiddlewareHandler {
  return async (c, next) => {
    const ip = c.req.header("cf-connecting-ip") || c.req.header("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const key = `${name}:${ip}`, now = Date.now(); let b = buckets.get(key);
    if (!b || b.reset <= now) { b = { count: 0, reset: now + WINDOW_MS }; buckets.set(key, b); }
    b.count++;
    const remaining = Math.max(0, limit - b.count), retry = Math.max(1, Math.ceil((b.reset - now) / 1000));
    c.header("X-RateLimit-Limit", String(limit)); c.header("X-RateLimit-Remaining", String(remaining));
    if (b.count > limit) { c.header("Retry-After", String(retry)); return c.json({ error: { code: "RATE_LIMITED", message: "Too many requests. Please wait a minute and try again." } }, 429); }
    if (buckets.size > MAX_BUCKETS) for (const [k, v] of buckets) if (v.reset <= now) buckets.delete(k);
    await next();
  };
}
/** General limit for every API route. */
export const rateLimit = rateLimitFor("all", 90);
/** Stricter limit for routes that call paid-quota providers. */
export const providerRateLimit = rateLimitFor("provider", 40);
