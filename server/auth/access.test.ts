import { describe, expect, it } from "vitest";
import { canEnterStats, canManageRoster } from "./access";

describe("role access rules", () => {
  it("allows managers and co-managers to manage the roster and stats", () => {
    for (const role of ["MANAGER", "CO_MANAGER"] as const) {
      expect(canManageRoster(role)).toBe(true);
      expect(canEnterStats(role)).toBe(true);
    }
  });

  it("denies players", () => {
    expect(canManageRoster("PLAYER")).toBe(false);
    expect(canEnterStats("PLAYER")).toBe(false);
  });
});
