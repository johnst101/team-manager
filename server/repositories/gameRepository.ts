import type { GameSource, GameStatus } from "../../shared/domain";
import { prisma } from "../db";
import { Prisma } from "../generated/prisma/client";

export interface Game {
  id: string;
  /** Stable iCal UID for feed-synced games; null for manual games. */
  externalUid: string | null;
  source: GameSource;
  status: GameStatus;
  summary: string;
  awayTeam: string;
  homeTeam: string;
  opponent: string;
  isHome: boolean;
  location: string | null;
  league: string | null;
  startsAt: Date;
  endsAt: Date | null;
  notes: string | null;
  rsvpPromptSentAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateGameInput {
  externalUid?: string | null;
  source: GameSource;
  status?: GameStatus;
  summary: string;
  awayTeam: string;
  homeTeam: string;
  opponent: string;
  isHome: boolean;
  location?: string | null;
  league?: string | null;
  startsAt: Date;
  endsAt?: Date | null;
  notes?: string | null;
}

export interface UpdateGameInput {
  status?: GameStatus;
  summary?: string;
  awayTeam?: string;
  homeTeam?: string;
  opponent?: string;
  isHome?: boolean;
  location?: string | null;
  league?: string | null;
  startsAt?: Date;
  endsAt?: Date | null;
  notes?: string | null;
}

export interface GameRepository {
  findAllUpcoming(now: Date): Promise<Game[]>;
  findById(id: string): Promise<Game | null>;
  findByExternalUid(externalUid: string): Promise<Game | null>;
  findNeedingRsvpPrompt(now: Date, windowEnd: Date): Promise<Game[]>;
  create(input: CreateGameInput): Promise<Game>;
  update(id: string, input: UpdateGameInput): Promise<Game>;
  delete(id: string): Promise<void>;
  markRsvpPromptSent(id: string, sentAt: Date): Promise<void>;
}

const gameSelect = {
  id: true,
  externalUid: true,
  source: true,
  status: true,
  summary: true,
  awayTeam: true,
  homeTeam: true,
  opponent: true,
  isHome: true,
  location: true,
  league: true,
  startsAt: true,
  endsAt: true,
  notes: true,
  rsvpPromptSentAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

export class PrismaGameRepository implements GameRepository {
  async findAllUpcoming(now: Date): Promise<Game[]> {
    return prisma.game.findMany({
      where: { startsAt: { gte: now } },
      orderBy: { startsAt: "asc" },
      select: gameSelect,
    });
  }

  async findById(id: string): Promise<Game | null> {
    return prisma.game.findUnique({ where: { id }, select: gameSelect });
  }

  async findByExternalUid(externalUid: string): Promise<Game | null> {
    return prisma.game.findUnique({
      where: { externalUid },
      select: gameSelect,
    });
  }

  async findNeedingRsvpPrompt(now: Date, windowEnd: Date): Promise<Game[]> {
    return prisma.game.findMany({
      where: {
        status: "SCHEDULED",
        rsvpPromptSentAt: null,
        startsAt: { gt: now, lte: windowEnd },
      },
      orderBy: { startsAt: "asc" },
      select: gameSelect,
    });
  }

  async create(input: CreateGameInput): Promise<Game> {
    return prisma.game.create({
      data: {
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
      },
      select: gameSelect,
    });
  }

  async update(id: string, input: UpdateGameInput): Promise<Game> {
    const data: Prisma.GameUpdateInput = {};
    if (input.status !== undefined) data.status = input.status;
    if (input.summary !== undefined) data.summary = input.summary;
    if (input.awayTeam !== undefined) data.awayTeam = input.awayTeam;
    if (input.homeTeam !== undefined) data.homeTeam = input.homeTeam;
    if (input.opponent !== undefined) data.opponent = input.opponent;
    if (input.isHome !== undefined) data.isHome = input.isHome;
    if (input.location !== undefined) data.location = input.location;
    if (input.league !== undefined) data.league = input.league;
    if (input.startsAt !== undefined) data.startsAt = input.startsAt;
    if (input.endsAt !== undefined) data.endsAt = input.endsAt;
    if (input.notes !== undefined) data.notes = input.notes;

    return prisma.game.update({ where: { id }, data, select: gameSelect });
  }

  async delete(id: string): Promise<void> {
    await prisma.game.delete({ where: { id } });
  }

  async markRsvpPromptSent(id: string, sentAt: Date): Promise<void> {
    await prisma.game.update({
      where: { id },
      data: { rsvpPromptSentAt: sentAt },
    });
  }
}
