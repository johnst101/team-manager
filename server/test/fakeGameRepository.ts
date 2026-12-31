import type {
  CreateGameInput,
  Game,
  GameRepository,
  UpdateGameInput,
} from "../repositories/gameRepository";

/** In-memory GameRepository for service tests. */
export class FakeGameRepository implements GameRepository {
  read(): Game[] {
    return [...this.games.values()];
  }

  constructor(private readonly games = new Map<string, Game>()) {}

  seed(game: Game): void {
    this.games.set(game.id, game);
  }

  private nextId = 1;

  findAllUpcoming(now: Date): Promise<Game[]> {
    return Promise.resolve(
      [...this.games.values()]
        .filter((g) => g.startsAt >= now)
        .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime()),
    );
  }

  findById(id: string): Promise<Game | null> {
    return Promise.resolve(this.games.get(id) ?? null);
  }

  findByExternalUid(externalUid: string): Promise<Game | null> {
    return Promise.resolve(
      [...this.games.values()].find((g) => g.externalUid === externalUid) ?? null,
    );
  }

  findNeedingRsvpPrompt(now: Date, windowEnd: Date): Promise<Game[]> {
    return Promise.resolve(
      [...this.games.values()].filter(
        (g) =>
          g.status === "SCHEDULED" &&
          g.rsvpPromptSentAt === null &&
          g.startsAt > now &&
          g.startsAt <= windowEnd,
      ),
    );
  }

  create(input: CreateGameInput): Promise<Game> {
    const now = new Date();
    const game: Game = {
      id: `g${this.nextId++}`,
      externalUid: input.externalUid ?? null,
      source: input.source,
      status: input.status ?? "SCHEDULED",
      summary: input.summary,
      awayTeam: input.awayTeam,
      homeTeam: input.homeTeam,
      opponent: input.opponent,
      isHome: input.isHome,
      location: input.location ?? null,
      league: input.league ?? null,
      startsAt: input.startsAt,
      endsAt: input.endsAt ?? null,
      notes: input.notes ?? null,
      rsvpPromptSentAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.games.set(game.id, game);
    return Promise.resolve(game);
  }

  update(id: string, input: UpdateGameInput): Promise<Game> {
    const existing = this.games.get(id);
    if (!existing) throw new Error("not found");
    const updated = { ...existing, ...input };
    this.games.set(id, updated);
    return Promise.resolve(updated);
  }

  delete(id: string): Promise<void> {
    this.games.delete(id);
    return Promise.resolve();
  }

  markRsvpPromptSent(id: string, sentAt: Date): Promise<void> {
    const existing = this.games.get(id);
    if (existing) {
      this.games.set(id, { ...existing, rsvpPromptSentAt: sentAt });
    }
    return Promise.resolve();
  }
}
