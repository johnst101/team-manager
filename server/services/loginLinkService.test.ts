import { describe, expect, it } from "vitest";
import type { SessionUser } from "../../shared/domain";
import type {
  CreateLoginTokenInput,
  LoginTokenRepository,
} from "../repositories/loginTokenRepository";
import { hashLoginToken } from "../auth/loginToken";
import { LoginLinkService } from "./loginLinkService";

interface StoredToken extends CreateLoginTokenInput {
  usedAt: Date | null;
  player: SessionUser;
}

/** In-memory token store mirroring the repository's single-use semantics. */
class FakeLoginTokenRepository implements LoginTokenRepository {
  readonly rows = new Map<string, StoredToken>();

  constructor(private readonly players: Record<string, SessionUser>) {}

  create(input: CreateLoginTokenInput): Promise<void> {
    const player = this.players[input.playerId];
    if (!player) throw new Error("missing player");
    this.rows.set(input.tokenHash, { ...input, usedAt: null, player });
    return Promise.resolve();
  }

  invalidateUnusedForPlayer(playerId: string, now: Date): Promise<void> {
    for (const row of this.rows.values()) {
      if (row.playerId === playerId && !row.usedAt) row.usedAt = now;
    }
    return Promise.resolve();
  }

  findUserByValidToken(tokenHash: string, now: Date): Promise<SessionUser | null> {
    const row = this.rows.get(tokenHash);
    if (!row || row.usedAt || row.expiresAt <= now) return Promise.resolve(null);
    return Promise.resolve(row.player);
  }

  consume(tokenHash: string, now: Date): Promise<SessionUser | null> {
    const row = this.rows.get(tokenHash);
    if (!row || row.usedAt || row.expiresAt <= now) return Promise.resolve(null);
    row.usedAt = now;
    return Promise.resolve(row.player);
  }
}

const users: Record<string, SessionUser> = {
  p1: { id: "p1", name: "Tyler", role: "MANAGER" },
  p2: { id: "p2", name: "Sam", role: "PLAYER" },
};

function setup() {
  const tokens = new FakeLoginTokenRepository(users);
  let now = new Date("2026-01-01T00:00:00Z");
  const service = new LoginLinkService(tokens, 24 * 60 * 60 * 1000, () => now);
  return {
    tokens,
    service,
    advance: (ms: number) => {
      now = new Date(now.getTime() + ms);
    },
  };
}

describe("LoginLinkService", () => {
  it("stores only a hash, not the raw token", async () => {
    const { tokens, service } = setup();
    const { token } = await service.createForPlayer("p1");
    expect(tokens.rows.has(token)).toBe(false);
    expect(tokens.rows.has(hashLoginToken(token))).toBe(true);
  });

  it("inspects a valid token and identifies the player", async () => {
    const { service } = setup();
    const { token } = await service.createForPlayer("p2");
    await expect(service.inspect(token)).resolves.toEqual(users.p2);
  });

  it("consumes a token only once", async () => {
    const { service } = setup();
    const { token } = await service.createForPlayer("p1");
    await expect(service.consume(token)).resolves.toEqual(users.p1);
    await expect(service.consume(token)).resolves.toBeNull();
    await expect(service.inspect(token)).resolves.toBeNull();
  });

  it("issuing a new link invalidates earlier unused links", async () => {
    const { service } = setup();
    const first = await service.createForPlayer("p1");
    const second = await service.createForPlayer("p1");
    await expect(service.inspect(first.token)).resolves.toBeNull();
    await expect(service.consume(first.token)).resolves.toBeNull();
    await expect(service.consume(second.token)).resolves.toEqual(users.p1);
  });

  it("rejects expired tokens", async () => {
    const { service, advance } = setup();
    const { token } = await service.createForPlayer("p1");
    advance(24 * 60 * 60 * 1000 + 1);
    await expect(service.inspect(token)).resolves.toBeNull();
    await expect(service.consume(token)).resolves.toBeNull();
  });

  it("rejects unknown and empty tokens", async () => {
    const { service } = setup();
    await expect(service.consume("bogus")).resolves.toBeNull();
    await expect(service.consume("")).resolves.toBeNull();
    await expect(service.inspect("")).resolves.toBeNull();
  });
});
