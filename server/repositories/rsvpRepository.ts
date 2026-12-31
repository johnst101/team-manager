import type { Role, RsvpStatus } from "../../shared/domain";
import { prisma } from "../db";

export interface RsvpWithPlayer {
  id: string;
  gameId: string;
  playerId: string;
  status: RsvpStatus;
  playerName: string;
  playerRole: Role;
  updatedAt: Date;
}

export interface RsvpRepository {
  findByGameIds(gameIds: string[]): Promise<RsvpWithPlayer[]>;
  upsert(gameId: string, playerId: string, status: RsvpStatus): Promise<RsvpWithPlayer>;
}

const rsvpSelect = {
  id: true,
  gameId: true,
  playerId: true,
  status: true,
  updatedAt: true,
  player: { select: { name: true, role: true } },
} as const;

function toRsvp(row: {
  id: string;
  gameId: string;
  playerId: string;
  status: RsvpStatus;
  updatedAt: Date;
  player: { name: string; role: Role };
}): RsvpWithPlayer {
  return {
    id: row.id,
    gameId: row.gameId,
    playerId: row.playerId,
    status: row.status,
    playerName: row.player.name,
    playerRole: row.player.role,
    updatedAt: row.updatedAt,
  };
}

export class PrismaRsvpRepository implements RsvpRepository {
  async findByGameIds(gameIds: string[]): Promise<RsvpWithPlayer[]> {
    if (gameIds.length === 0) return [];
    const rows = await prisma.rsvp.findMany({
      where: { gameId: { in: gameIds } },
      orderBy: { updatedAt: "asc" },
      select: rsvpSelect,
    });
    return rows.map(toRsvp);
  }

  async upsert(
    gameId: string,
    playerId: string,
    status: RsvpStatus,
  ): Promise<RsvpWithPlayer> {
    const row = await prisma.rsvp.upsert({
      where: { gameId_playerId: { gameId, playerId } },
      create: { gameId, playerId, status },
      update: { status },
      select: rsvpSelect,
    });
    return toRsvp(row);
  }
}
