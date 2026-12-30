import { prisma } from "../db";

export type Role = "MANAGER" | "CO_MANAGER" | "PLAYER";

/** Roster-facing player shape. Never includes credentials. */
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

/** Internal shape used only for credential checks; contains the password hash. */
export interface PlayerAuthRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string | null;
  role: Role;
  active: boolean;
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
  /** Looks up the credential record for a normalized (lowercase) email. */
  findAuthByEmail(email: string): Promise<PlayerAuthRecord | null>;
  /** Persists a new player and returns the stored record. */
  create(input: CreatePlayerInput): Promise<Player>;
}

const playerSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  positions: true,
  active: true,
  createdAt: true,
  updatedAt: true,
} as const;

export class PrismaPlayerRepository implements PlayerRepository {
  async findAllActive(): Promise<Player[]> {
    return prisma.player.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: playerSelect,
    });
  }

  async findAuthByEmail(email: string): Promise<PlayerAuthRecord | null> {
    const row = await prisma.player.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
        role: true,
        active: true,
      },
    });
    if (!row || row.email === null) return null;
    return { ...row, email: row.email };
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
      select: playerSelect,
    });
  }
}
