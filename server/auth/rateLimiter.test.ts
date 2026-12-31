import { describe, expect, it } from "vitest";
import { FixedWindowRateLimiter } from "./rateLimiter";

describe("FixedWindowRateLimiter", () => {
  it("allows up to the limit within the window, then blocks", () => {
    const now = 1_000_000;
    const limiter = new FixedWindowRateLimiter(() => now);

    expect(limiter.consume("email:a", 3, 60_000).allowed).toBe(true);
    expect(limiter.consume("email:a", 3, 60_000).allowed).toBe(true);
    expect(limiter.consume("email:a", 3, 60_000).allowed).toBe(true);
    const blocked = limiter.consume("email:a", 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(60);
  });

  it("tracks keys independently and resets after the window", () => {
    let now = 1_000_000;
    const limiter = new FixedWindowRateLimiter(() => now);

    limiter.consume("email:a", 1, 60_000);
    expect(limiter.consume("email:a", 1, 60_000).allowed).toBe(false);
    expect(limiter.consume("email:b", 1, 60_000).allowed).toBe(true);

    now += 60_001;
    expect(limiter.consume("email:a", 1, 60_000).allowed).toBe(true);
  });
});
