import { beforeAll, describe, expect, it } from "vitest";
import { signSessionToken, verifySessionToken } from "./sessionToken";

beforeAll(() => {
  process.env.AUTH_SECRET = "test-secret-at-least-32-characters-long";
});

describe("session token", () => {
  it("round-trips a valid session payload", async () => {
    const token = await signSessionToken({
      id: "player-1",
      name: "Tyler",
      role: "MANAGER",
    });
    await expect(verifySessionToken(token)).resolves.toEqual({
      id: "player-1",
      name: "Tyler",
      role: "MANAGER",
    });
  });

  it("rejects a tampered token", async () => {
    const token = await signSessionToken({
      id: "player-1",
      name: "Tyler",
      role: "PLAYER",
    });
    const tampered = `${token.slice(0, -2)}xx`;
    await expect(verifySessionToken(tampered)).resolves.toBeNull();
  });

  it("rejects malformed input", async () => {
    await expect(verifySessionToken("not-a-jwt")).resolves.toBeNull();
  });
});
