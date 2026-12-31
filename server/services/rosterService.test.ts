import { describe, expect, it } from "vitest";
import type { CreatePlayerInput, Player, PlayerRepository, UpdatePlayerInput } from "../repositories/playerRepository";
import { RosterService } from "./rosterService";

/** In-memory fake: service tests must not need a database. */
class FakePlayerRepository implements PlayerRepository {
  readonly created: CreatePlayerInput[] = [];
  private readonly players = new Map<string, Player>();

  constructor(private readonly nextId = 1) {}

  findAllActive(): Promise<Player[]> {
    return Promise.resolve(
      [...this.players.values()].filter((player) => player.active),
    );
  }

  findAllInactive(): Promise<Player[]> {
    return Promise.resolve(
      [...this.players.values()].filter((player) => !player.active),
    );
  }

  findById(id: string): Promise<Player | null> {
    return Promise.resolve(this.players.get(id) ?? null);
  }

  findByEmail(email: string): Promise<Player | null> {
    return Promise.resolve(
      [...this.players.values()].find((player) => player.email === email) ??
        null,
    );
  }

  delete(id: string): Promise<void> {
    this.players.delete(id);
    return Promise.resolve();
  }

  create(input: CreatePlayerInput): Promise<Player> {
    this.created.push(input);
    const player: Player = {
      id: `p${this.nextId}`,
      name: input.name,
      phone: input.phone,
      email: input.email ?? null,
      jerseyNumber: input.jerseyNumber ?? null,
      bats: input.bats ?? null,
      throws: input.throws ?? null,
      role: input.role ?? "PLAYER",
      positions: input.positions,
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.players.set(player.id, player);
    return Promise.resolve(player);
  }

  update(id: string, input: UpdatePlayerInput): Promise<Player> {
    const existing = this.players.get(id);
    if (!existing) throw new Error("not found");
    const updated = { ...existing, ...input };
    this.players.set(id, updated);
    return Promise.resolve(updated);
  }
}

const basePlayer = {
  name: "Tyler Johnson",
  phone: "555-123-4567",
  positions: ["SS", "RF"],
};

function setup() {
  const repo = new FakePlayerRepository();
  return { repo, service: new RosterService(repo) };
}

describe("RosterService.addPlayer", () => {
  it("trims the name, lowercases email, and normalizes positions", async () => {
    const { repo, service } = setup();
    const player = await service.addPlayer({
      name: "  Tyler Johnson  ",
      phone: " 555-123-4567 ",
      email: " Tyler@Example.COM ",
      positions: ["ss", " RF "],
      bats: "r",
      throws: "l",
      jerseyNumber: "12",
    });
    expect(player.name).toBe("Tyler Johnson");
    expect(player.phone).toBe("(555) 123-4567");
    expect(player.email).toBe("tyler@example.com");
    expect(player.positions).toEqual(["SS", "RF"]);
    expect(player.bats).toBe("R");
    expect(player.throws).toBe("L");
    expect(player.jerseyNumber).toBe(12);
    expect(repo.created).toHaveLength(1);
  });

  it("requires name, phone, and at least 2 positions", async () => {
    const { service } = setup();
    await expect(service.addPlayer({ ...basePlayer, name: "   " })).rejects.toThrow(
      "Player name is required.",
    );
    await expect(service.addPlayer({ ...basePlayer, phone: "" })).rejects.toThrow(
      "Phone number is required.",
    );
    await expect(
      service.addPlayer({ ...basePlayer, phone: "abc" }),
    ).rejects.toThrow("Enter a 10-digit phone number.");
    await expect(
      service.addPlayer({ ...basePlayer, phone: "555-1234" }),
    ).rejects.toThrow("Enter a 10-digit phone number.");
    await expect(
      service.addPlayer({ ...basePlayer, positions: ["SS"] }),
    ).rejects.toThrow("Select at least 2 positions.");
    await expect(
      service.addPlayer({ ...basePlayer, positions: undefined }),
    ).rejects.toThrow("Select at least 2 positions.");
  });

  it("rejects invalid positions, duplicates, email, jersey, bats, throws", async () => {
    const { service } = setup();
    await expect(
      service.addPlayer({ ...basePlayer, positions: ["SS", "X"] }),
    ).rejects.toThrow("Invalid position: X.");
    await expect(
      service.addPlayer({ ...basePlayer, positions: ["SS", "ss"] }),
    ).rejects.toThrow("Each position may only be selected once.");
    await expect(
      service.addPlayer({ ...basePlayer, email: "not-an-email" }),
    ).rejects.toThrow("Invalid email address.");
    await expect(
      service.addPlayer({ ...basePlayer, jerseyNumber: 1.5 }),
    ).rejects.toThrow("Jersey number must be a whole number between 0 and 99.");
    await expect(
      service.addPlayer({ ...basePlayer, jerseyNumber: 100 }),
    ).rejects.toThrow("Jersey number must be a whole number between 0 and 99.");
    await expect(
      service.addPlayer({ ...basePlayer, bats: "X" }),
    ).rejects.toThrow("Bats must be R, L, or S.");
    await expect(
      service.addPlayer({ ...basePlayer, throws: "S" }),
    ).rejects.toThrow("Throws must be R or L.");
  });

  it("accepts all 10 positions in ranked order", async () => {
    const { service } = setup();
    const all = ["P", "C", "1B", "2B", "SS", "3B", "LF", "LCF", "RCF", "RF"];
    const player = await service.addPlayer({ ...basePlayer, positions: all });
    expect(player.positions).toEqual(all);
  });

  it("treats blank optional fields as null", async () => {
    const { service } = setup();
    const player = await service.addPlayer({
      ...basePlayer,
      email: "  ",
      jerseyNumber: "",
      bats: "",
      throws: "",
    });
    expect(player.email).toBeNull();
    expect(player.jerseyNumber).toBeNull();
    expect(player.bats).toBeNull();
    expect(player.throws).toBeNull();
  });
});

describe("RosterService.invitePlayer", () => {
  it("creates an incomplete player with only name and phone", async () => {
    const { service } = setup();
    const player = await service.invitePlayer({
      name: "New Player",
      phone: "555-000-1111",
    });
    expect(player.name).toBe("New Player");
    expect(player.positions).toEqual([]);
  });
});

describe("RosterService.updatePlayer / updateOwnProfile", () => {
  async function withPlayer() {
    const { repo, service } = setup();
    const player = await service.addPlayer(basePlayer);
    return { repo, service, player };
  }

  it("updates provided fields and preserves the rest", async () => {
    const { service, player } = await withPlayer();
    const updated = await service.updatePlayer(player.id, { jerseyNumber: 7 });
    expect(updated.jerseyNumber).toBe(7);
    expect(updated.name).toBe(player.name);
  });

  it("can clear nullable fields", async () => {
    const { service, player } = await withPlayer();
    await service.updatePlayer(player.id, { email: "me@example.com" });
    const cleared = await service.updatePlayer(player.id, {
      email: null,
      jerseyNumber: null,
    });
    expect(cleared.email).toBeNull();
    expect(cleared.jerseyNumber).toBeNull();
  });

  it("allows managers to change role and active status", async () => {
    const { service, player } = await withPlayer();
    const updated = await service.updatePlayer(player.id, {
      role: "CO_MANAGER",
      active: false,
    });
    expect(updated.role).toBe("CO_MANAGER");
    expect(updated.active).toBe(false);
  });

  it("ignores role/active on self-service updates", async () => {
    const { service, player } = await withPlayer();
    const updated = await service.updateOwnProfile(player.id, {
      phone: "555-222-3333",
      role: "MANAGER",
      active: false,
    });
    expect(updated.phone).toBe("(555) 222-3333");
    expect(updated.role).toBe("PLAYER");
    expect(updated.active).toBe(true);
  });

  it("validates positions on update", async () => {
    const { service, player } = await withPlayer();
    await expect(
      service.updateOwnProfile(player.id, { positions: ["P"] }),
    ).rejects.toThrow("Select at least 2 positions.");
  });

  it("prevents managers from deactivating or deleting themselves", async () => {
    const { service, player } = await withPlayer();
    await expect(
      service.updatePlayer(player.id, { active: false }, player.id),
    ).rejects.toThrow("You can't deactivate your own account.");
    await expect(service.deletePlayer(player.id, player.id)).rejects.toThrow(
      "You can't delete your own account.",
    );
  });

  it("deactivates (kept, hidden from active, reactivatable) and deletes", async () => {
    const { service, player } = await withPlayer();
    await service.updatePlayer(player.id, { active: false }, "other-manager");
    await expect(service.listPlayers()).resolves.toEqual([]);
    const inactive = await service.listInactivePlayers();
    expect(inactive.map((p) => p.id)).toEqual([player.id]);

    await service.updatePlayer(player.id, { active: true }, "other-manager");
    await expect(service.listPlayers()).resolves.toHaveLength(1);

    await service.deletePlayer(player.id, "other-manager");
    await expect(service.listPlayers()).resolves.toEqual([]);
  });
});
