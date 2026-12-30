import { prisma } from "../db";

export type Role = "MANAGER" | "CO_MANAGER" | "PLAYER";

export interface Player {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: Role;
  /** Preferred positions in preference order, normalized uppercase (e.g. ["P", "SS"]). */
  positions: string[];
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreatePlayerInput {
  name: string;
  email?: string;
  phone?: string;
  role?: Role;
  positions?: string[];
}

/**
 * Data access contract for the roster. Services depend on this interface,
 * never on Prisma directly, so they can be tested without a database.
 */
export interface PlayerRepository {
  /** All active players, ordered by name ascending. */
  findAllActive(): Promise<Player[]>;
  /** Persists a new player and returns the stored record. */
  create(input: CreatePlayerInput): Promise<Player>;
}

export class PrismaPlayerRepository implements PlayerRepository {
  async findAllActive(): Promise<Player[]> {
    return prisma.player.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
    });
  }

  async create(input: CreatePlayerInput): Promise<Player> {
    return prisma.player.create({
      data: {
        name: input.name,
        email: input.email ?? null,
        phone: input.phone ?? null,
        role: input.role ?? "PLAYER",
        positions: input.positions ?? [],
      },
    });
  }
}
