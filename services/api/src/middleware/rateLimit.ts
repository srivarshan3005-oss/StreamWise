import type { MiddlewareHandler } from "hono";
/** Per-isolate best-effort limiter; use a shared durable store for strict global limits. */
const buckets = new Map<string, { count: number; reset: number }>();
export const rateLimit: MiddlewareHandler = async (c, next) => {
  const key = c.req.header("cf-connecting-ip") || "unknown";
  const now = Date.now(); let bucket = buckets.get(key);
  if (!bucket || bucket.reset <= now) { bucket = { count: 0, reset: now + 60_000 }; buckets.set(key, bucket); }
  bucket.count++;
  if (bucket.count > 90) return c.json({ error: { code: "RATE_LIMITED", message: "Too many requests. Please wait a minute and try again." } }, 429);
  if (buckets.size > 5000) for (const [k,v] of buckets) if (v.reset <= now) buckets.delete(k);
  await next();
};
