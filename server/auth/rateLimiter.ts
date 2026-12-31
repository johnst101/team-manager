export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds?: number;
}

/**
 * Simple in-memory fixed-window rate limiter. Sufficient for a single-process
 * deployment; state resets on restart and is per instance.
 */
export class FixedWindowRateLimiter {
  private readonly hits = new Map<string, { count: number; resetAt: number }>();

  constructor(private readonly now: () => number = () => Date.now()) {}

  /** Counts one attempt for `key`; returns allowed=false once `limit` is exceeded. */
  consume(key: string, limit: number, windowMs: number): RateLimitResult {
    const now = this.now();

    // Opportunistic cleanup so the map can't grow unbounded.
    if (this.hits.size > 10_000) {
      for (const [entryKey, entry] of this.hits) {
        if (entry.resetAt <= now) this.hits.delete(entryKey);
      }
    }

    const entry = this.hits.get(key);
    if (!entry || entry.resetAt <= now) {
      this.hits.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true };
    }
    if (entry.count >= limit) {
      return {
        allowed: false,
        retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000),
      };
    }
    entry.count += 1;
    return { allowed: true };
  }
}
