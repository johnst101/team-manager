import { describe, expect, it } from "vitest";
import { BcryptPasswordHasher } from "../auth/passwordHasher";
import type {
  Player,
  PlayerAuthRecord,
  PlayerRepository,
} from "../repositories/playerRepository";
import { AuthService } from "./authService";

class FakePlayerRepository implements PlayerRepository {
  constructor(private readonly authRecords: PlayerAuthRecord[] = []) {}

  findAllActive(): Promise<Player[]> {
    return Promise.resolve([]);
  }

  findAuthByEmail(email: string): Promise<PlayerAuthRecord | null> {
    return Promise.resolve(
      this.authRecords.find((r) => r.email === email) ?? null,
    );
  }

  create(): Promise<Player> {
    throw new Error("not used");
  }
}

const hasher = new BcryptPasswordHasher(4);

async function record(overrides: Partial<PlayerAuthRecord> = {}): Promise<PlayerAuthRecord> {
  return {
    id: "p1",
    name: "Tyler Johnson",
    email: "tyler@example.com",
    passwordHash: await hasher.hash("correct-horse"),
    role: "MANAGER",
    active: true,
    ...overrides,
  };
}

describe("AuthService.login", () => {
  it("returns the user for valid credentials (case-insensitive email)", async () => {
    const service = new AuthService(
      new FakePlayerRepository([await record()]),
      hasher,
    );
    const user = await service.login("  TYLER@example.com ", "correct-horse");
    expect(user).toEqual({ id: "p1", name: "Tyler Johnson", role: "MANAGER" });
  });

  it("rejects a wrong password", async () => {
    const service = new AuthService(
      new FakePlayerRepository([await record()]),
      hasher,
    );
    await expect(service.login("tyler@example.com", "wrong")).resolves.toBeNull();
  });

  it("rejects unknown emails", async () => {
    const service = new AuthService(new FakePlayerRepository([]), hasher);
    await expect(
      service.login("nobody@example.com", "correct-horse"),
    ).resolves.toBeNull();
  });

  it("rejects inactive players", async () => {
    const service = new AuthService(
      new FakePlayerRepository([await record({ active: false })]),
      hasher,
    );
    await expect(
      service.login("tyler@example.com", "correct-horse"),
    ).resolves.toBeNull();
  });

  it("rejects players without a password set", async () => {
    const service = new AuthService(
      new FakePlayerRepository([await record({ passwordHash: null })]),
      hasher,
    );
    await expect(
      service.login("tyler@example.com", "correct-horse"),
    ).resolves.toBeNull();
  });

  it("rejects empty input", async () => {
    const service = new AuthService(
      new FakePlayerRepository([await record()]),
      hasher,
    );
    await expect(service.login("", "correct-horse")).resolves.toBeNull();
    await expect(service.login("tyler@example.com", "")).resolves.toBeNull();
  });
});
