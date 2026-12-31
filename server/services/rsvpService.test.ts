import { describe, expect, it } from "vitest";
import type { Game, GameRepository } from "../repositories/gameRepository";
import type { Player, PlayerRepository } from "../repositories/playerRepository";
import type {
  RsvpRepository,
  RsvpWithPlayer,
} from "../repositories/rsvpRepository";
import { RsvpService } from "./rsvpService";

function game(overrides: Partial<Game> = {}): Game {
  const now = new Date();
  return {
    id: "g1",
    externalUid: null,
    source: "MANUAL",
    status: "SCHEDULED",
    summary: "vs. Rivals",
    awayTeam: "Rivals",
    homeTeam: "Us",
    opponent: "Rivals",
    isHome: true,
    location: null,
    league: null,
    startsAt: new Date(now.getTime() + 86_400_000),
    endsAt: null,
    notes: null,
    rsvpPromptSentAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function fakePlayer(overrides: Partial<Player> = {}): Player {
  const now = new Date();
  return {
    id: "p1",
    name: "Tyler",
    phone: "(555) 123-4567",
    email: "tyler@example.com",
    jerseyNumber: null,
    bats: null,
    throws: null,
    role: "PLAYER",
    positions: ["SS", "RF"],
    active: true,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

const gamesRepo = (games: Game[]): GameRepository =>
  ({
    findAllUpcoming: () => Promise.resolve(games),
    findById: (id: string) => Promise.resolve(games.find((g) => g.id === id) ?? null),
    findByExternalUid: () => Promise.resolve(null),
    findNeedingRsvpPrompt: () => Promise.resolve([]),
    create: () => {
      throw new Error("not used");
    },
    update: () => {
      throw new Error("not used");
    },
    delete: () => Promise.resolve(),
    markRsvpPromptSent: () => Promise.resolve(),
  }) satisfies GameRepository;

const playersRepo = (players: Player[]): PlayerRepository =>
  ({
    findAllActive: () => Promise.resolve(players.filter((p) => p.active)),
    findAllInactive: () => Promise.resolve(players.filter((p) => !p.active)),
    findById: (id: string) => Promise.resolve(players.find((p) => p.id === id) ?? null),
    findByEmail: () => Promise.resolve(null),
    create: () => {
      throw new Error("not used");
    },
    update: () => {
      throw new Error("not used");
    },
    delete: () => Promise.resolve(),
  }) satisfies PlayerRepository;

class FakeRsvpRepository implements RsvpRepository {
  readonly rows = new Map<string, RsvpWithPlayer>();

  constructor(private readonly players: Player[]) {}

  findByGameIds(gameIds: string[]): Promise<RsvpWithPlayer[]> {
    return Promise.resolve(
      [...this.rows.values()].filter((r) => gameIds.includes(r.gameId)),
    );
  }

  upsert(gameId: string, playerId: string, status: "GOING" | "NOT_GOING") {
    const player = this.players.find((p) => p.id === playerId);
    const row: RsvpWithPlayer = {
      id: `${gameId}-${playerId}`,
      gameId,
      playerId,
      status,
      playerName: player?.name ?? "Unknown",
      playerRole: player?.role ?? "PLAYER",
      updatedAt: new Date(),
    };
    this.rows.set(row.id, row);
    return Promise.resolve(row);
  }
}

function setup(games: Game[] = [game()], players: Player[] = [fakePlayer()]) {
  const rsvps = new FakeRsvpRepository(players);
  const service = new RsvpService(
    gamesRepo(games),
    playersRepo(players),
    rsvps,
  );
  return { service, rsvps, players };
}

describe("RsvpService.setRsvp", () => {
  it("saves going / not going and can change the response", async () => {
    const { service } = setup();
    await expect(service.setRsvp("g1", "p1", "GOING")).resolves.toMatchObject({
      status: "GOING",
    });
    await expect(service.setRsvp("g1", "p1", "NOT_GOING")).resolves.toMatchObject({
      status: "NOT_GOING",
    });
    const list = await service.listForGame("g1");
    expect(list).toHaveLength(1);
    expect(list[0]?.status).toBe("NOT_GOING");
  });

  it("rejects invalid status, missing game, cancelled game, inactive player", async () => {
    const { service } = setup(
      [game(), game({ id: "g2", status: "CANCELLED" })],
      [fakePlayer(), fakePlayer({ id: "p2", active: false })],
    );
    await expect(service.setRsvp("g1", "p1", "MAYBE")).rejects.toThrow(
      "Choose going or not going.",
    );
    await expect(service.setRsvp("missing", "p1", "GOING")).rejects.toThrow(
      "Game not found.",
    );
    await expect(service.setRsvp("g2", "p1", "GOING")).rejects.toThrow(
      "This game has been cancelled.",
    );
    await expect(service.setRsvp("g1", "p2", "GOING")).rejects.toThrow(
      "Only active players can RSVP.",
    );
  });

  it("counts responses per game", async () => {
    const { service } = setup(
      [game(), game({ id: "g2" })],
      [fakePlayer(), fakePlayer({ id: "p2", name: "Sam" })],
    );
    await service.setRsvp("g1", "p1", "GOING");
    await service.setRsvp("g1", "p2", "NOT_GOING");
    await expect(service.countsForGames(["g1", "g2"])).resolves.toEqual({
      g1: { going: 1, notGoing: 1 },
      g2: { going: 0, notGoing: 0 },
    });
  });
});
