import {
  RSVP_STATUSES,
  type RsvpStatus,
} from "../../shared/domain";
import { NotFoundError, ValidationError } from "../domain/errors";
import type { GameRepository } from "../repositories/gameRepository";
import type { PlayerRepository } from "../repositories/playerRepository";
import type {
  RsvpRepository,
  RsvpWithPlayer,
} from "../repositories/rsvpRepository";

export interface RsvpCounts {
  going: number;
  notGoing: number;
}

export class RsvpService {
  constructor(
    private readonly games: GameRepository,
    private readonly players: PlayerRepository,
    private readonly rsvps: RsvpRepository,
  ) {}

  async setRsvp(
    gameId: string,
    playerId: string,
    rawStatus: unknown,
  ): Promise<RsvpWithPlayer> {
    if (
      typeof rawStatus !== "string" ||
      !RSVP_STATUSES.includes(rawStatus as RsvpStatus)
    ) {
      throw new ValidationError("Choose going or not going.");
    }

    const game = await this.games.findById(gameId);
    if (!game) throw new NotFoundError("Game not found.");
    if (game.status === "CANCELLED") {
      throw new ValidationError("This game has been cancelled.");
    }

    const player = await this.players.findById(playerId);
    if (!player || !player.active) {
      throw new ValidationError("Only active players can RSVP.");
    }

    return this.rsvps.upsert(gameId, playerId, rawStatus as RsvpStatus);
  }

  listForGame(gameId: string): Promise<RsvpWithPlayer[]> {
    return this.rsvps.findByGameIds([gameId]);
  }

  listForGames(gameIds: string[]): Promise<RsvpWithPlayer[]> {
    return this.rsvps.findByGameIds(gameIds);
  }

  async countsForGames(gameIds: string[]): Promise<Record<string, RsvpCounts>> {
    const rows = await this.rsvps.findByGameIds(gameIds);
    const counts: Record<string, RsvpCounts> = {};
    for (const gameId of gameIds) counts[gameId] = { going: 0, notGoing: 0 };
    for (const row of rows) {
      const entry = counts[row.gameId];
      if (!entry) continue;
      if (row.status === "GOING") entry.going++;
      else entry.notGoing++;
    }
    return counts;
  }
}
