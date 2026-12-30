import type {
  CreatePlayerInput,
  Player,
  PlayerRepository,
} from "../repositories/playerRepository";

/** Roster use-cases. All roster business rules live here, not in routes or repositories. */
export class RosterService {
  constructor(private readonly players: PlayerRepository) {}

  listPlayers(): Promise<Player[]> {
    return this.players.findAllActive();
  }

  /**
   * Validates and normalizes the input, then persists the player.
   * Throws Error with a user-facing message when the input is invalid.
   */
  async addPlayer(input: CreatePlayerInput): Promise<Player> {
    const name = input.name.trim();
    if (!name) {
      throw new Error("Player name is required.");
    }

    const email = input.email?.trim().toLowerCase() || undefined;
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Invalid email address.");
    }

    const positions = [
      ...new Set(
        (input.positions ?? [])
          .map((p) => p.trim().toUpperCase())
          .filter(Boolean),
      ),
    ];

    return this.players.create({
      name,
      email,
      phone: input.phone?.trim() || undefined,
      role: input.role,
      positions,
    });
  }
}
