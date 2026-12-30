import { describe, expect, it } from "vitest";
import type {
  CreatePlayerInput,
  Player,
  PlayerAuthRecord,
  PlayerRepository,
} from "../repositories/playerRepository";
import { RosterService } from "./rosterService";

/** In-memory fake: service tests must not need a database. */
class FakePlayerRepository implements PlayerRepository {
  readonly created: CreatePlayerInput[] = [];

  findAllActive(): Promise<Player[]> {
    return Promise.resolve([]);
  }

  findAuthByEmail(): Promise<PlayerAuthRecord | null> {
    return Promise.resolve(null);
  }

  create(input: CreatePlayerInput): Promise<Player> {
    this.created.push(input);
    return Promise.resolve({
      id: "test-id",
      name: input.name,
      email: input.email ?? null,
      phone: input.phone ?? null,
      role: input.role ?? "PLAYER",
      positions: input.positions ?? [],
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }
}

function setup() {
  const repo = new FakePlayerRepository();
  return { repo, service: new RosterService(repo) };
}

describe("RosterService.addPlayer", () => {
  it("trims the name and persists the player", async () => {
    const { repo, service } = setup();
    const player = await service.addPlayer({ name: "  Tyler Johnson  " });
    expect(player.name).toBe("Tyler Johnson");
    expect(repo.created).toHaveLength(1);
  });

  it("rejects an empty name", async () => {
    const { repo, service } = setup();
    await expect(service.addPlayer({ name: "   " })).rejects.toThrow(
      "Player name is required.",
    );
    expect(repo.created).toHaveLength(0);
  });

  it("rejects an invalid email", async () => {
    const { service } = setup();
    await expect(
      service.addPlayer({ name: "Tyler", email: "not-an-email" }),
    ).rejects.toThrow("Invalid email address.");
  });

  it("normalizes positions to uppercase and removes duplicates/blanks", async () => {
    const { repo, service } = setup();
    await service.addPlayer({
      name: "Tyler",
      positions: ["ss", " SS ", "", "cf"],
    });
    expect(repo.created[0]?.positions).toEqual(["SS", "CF"]);
  });

  it("converts blank optional fields to undefined and lowercases email", async () => {
    const { repo, service } = setup();
    await service.addPlayer({ name: "Tyler", email: "  ", phone: "" });
    expect(repo.created[0]?.email).toBeUndefined();
    expect(repo.created[0]?.phone).toBeUndefined();

    await service.addPlayer({ name: "Sam", email: " Sam@Example.COM " });
    expect(repo.created[1]?.email).toBe("sam@example.com");
  });
});
