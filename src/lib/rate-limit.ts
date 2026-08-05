/**
 * Minimal in-memory sliding-window rate limiter.
 * Good enough for a single-instance deployment; swap for Redis if scaled out.
 */
const buckets = new Map<string, number[]>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const window = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (window.length >= limit) {
    buckets.set(key, window);
    return false;
  }
  window.push(now);
  buckets.set(key, window);
  return true;
}

/** Best-effort client IP for rate-limit keys. */
export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") ?? "unknown";
}
