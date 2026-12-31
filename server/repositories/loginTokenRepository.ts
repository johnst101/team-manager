import type { SessionUser } from "../../shared/domain";
import { prisma } from "../db";

export interface CreateLoginTokenInput {
  tokenHash: string;
  playerId: string;
  expiresAt: Date;
}

export interface LoginTokenRepository {
  create(input: CreateLoginTokenInput): Promise<void>;
  /** Marks all unused tokens for a player as used, so only one link is active. */
  invalidateUnusedForPlayer(playerId: string, now: Date): Promise<void>;
  /**
   * Finds the active player for an unused, unexpired token without consuming it.
   * Used to render the "Continue as …" landing page.
   */
  findUserByValidToken(tokenHash: string, now: Date): Promise<SessionUser | null>;
  /**
   * Atomically marks a valid token as used and returns its active player.
   * Returns null if the token is unknown, already used, expired, or inactive.
   */
  consume(tokenHash: string, now: Date): Promise<SessionUser | null>;
}

function toSessionUser(row: {
  id: string;
  name: string;
  role: SessionUser["role"];
}): SessionUser {
  return { id: row.id, name: row.name, role: row.role };
}

export class PrismaLoginTokenRepository implements LoginTokenRepository {
  async create(input: CreateLoginTokenInput): Promise<void> {
    await prisma.loginToken.create({
      data: {
        tokenHash: input.tokenHash,
        playerId: input.playerId,
        expiresAt: input.expiresAt,
      },
    });
  }

  async invalidateUnusedForPlayer(playerId: string, now: Date): Promise<void> {
    await prisma.loginToken.updateMany({
      where: { playerId, usedAt: null },
      data: { usedAt: now },
    });
  }

  async findUserByValidToken(
    tokenHash: string,
    now: Date,
  ): Promise<SessionUser | null> {
    const row = await prisma.loginToken.findFirst({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: { gt: now },
        player: { active: true },
      },
      select: { player: { select: { id: true, name: true, role: true } } },
    });
    return row ? toSessionUser(row.player) : null;
  }

  async consume(tokenHash: string, now: Date): Promise<SessionUser | null> {
    const claimed = await prisma.loginToken.updateMany({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: { gt: now },
        player: { active: true },
      },
      data: { usedAt: now },
    });
    if (claimed.count === 0) return null;

    const row = await prisma.loginToken.findUnique({
      where: { tokenHash },
      select: { player: { select: { id: true, name: true, role: true } } },
    });
    return row ? toSessionUser(row.player) : null;
  }
}
