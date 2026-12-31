import type {
  BattingSide,
  Position,
  Role,
  ThrowingHand,
} from "../../shared/domain";
import { prisma } from "../db";
import { ConflictError } from "../domain/errors";
import { Prisma } from "../generated/prisma/client";

export interface Player {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  jerseyNumber: number | null;
  bats: BattingSide | null;
  throws: ThrowingHand | null;
  role: Role;
  /** Ranked position preferences, index 0 = most preferred. */
  positions: Position[];
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreatePlayerInput {
  name: string;
  phone: string;
  email?: string | null;
  jerseyNumber?: number | null;
  bats?: BattingSide | null;
  throws?: ThrowingHand | null;
  positions: Position[];
  role?: Role;
}

export interface UpdatePlayerInput {
  name?: string;
  phone?: string;
  email?: string | null;
  jerseyNumber?: number | null;
  bats?: BattingSide | null;
  throws?: ThrowingHand | null;
  positions?: Position[];
  role?: Role;
  active?: boolean;
}

/**
 * Data access contract for the roster. Services depend on this interface,
 * never on Prisma directly, so they can be tested without a database.
 */
export interface PlayerRepository {
  /** Active players, ordered by name ascending. */
  findAllActive(): Promise<Player[]>;
  /** Deactivated players, ordered by name ascending (kept for subbing/history). */
  findAllInactive(): Promise<Player[]>;
  findById(id: string): Promise<Player | null>;
  /** Looks up a player by normalized email (used for self-service login links). */
  findByEmail(email: string): Promise<Player | null>;
  create(input: CreatePlayerInput): Promise<Player>;
  update(id: string, input: UpdatePlayerInput): Promise<Player>;
  /** Permanently removes a player (and cascades login tokens). */
  delete(id: string): Promise<void>;
}

const playerSelect = {
  id: true,
  name: true,
  phone: true,
  email: true,
  jerseyNumber: true,
  bats: true,
  throws: true,
  role: true,
  positions: true,
  active: true,
  createdAt: true,
  updatedAt: true,
} as const;

type PlayerRow = Omit<Player, "positions"> & { positions: string[] };

function toPlayer(row: PlayerRow): Player {
  return { ...row, positions: row.positions as Position[] };
}

function rethrowUnique(error: unknown): never {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    // Prisma 7's driver adapter reports the constraint name inside
    // meta.driverAdapterError (and in the message) rather than meta.target.
    const details = `${JSON.stringify(error.meta ?? {})} ${error.message}`;
    if (details.includes("jerseyNumber")) {
      throw new ConflictError("That jersey number is already taken.");
    }
    if (details.includes("email")) {
      throw new ConflictError("That email is already in use.");
    }
    throw new ConflictError("That player conflicts with an existing player.");
  }
  throw error;
}

export class PrismaPlayerRepository implements PlayerRepository {
  async findAllActive(): Promise<Player[]> {
    const rows = await prisma.player.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: playerSelect,
    });
    return rows.map(toPlayer);
  }

  async findAllInactive(): Promise<Player[]> {
    const rows = await prisma.player.findMany({
      where: { active: false },
      orderBy: { name: "asc" },
      select: playerSelect,
    });
    return rows.map(toPlayer);
  }

  async findById(id: string): Promise<Player | null> {
    const row = await prisma.player.findUnique({
      where: { id },
      select: playerSelect,
    });
    return row ? toPlayer(row) : null;
  }

  async findByEmail(email: string): Promise<Player | null> {
    const row = await prisma.player.findUnique({
      where: { email },
      select: playerSelect,
    });
    return row ? toPlayer(row) : null;
  }

  async delete(id: string): Promise<void> {
    await prisma.player.delete({ where: { id } });
  }

  async create(input: CreatePlayerInput): Promise<Player> {
    try {
      const row = await prisma.player.create({
        data: {
          name: input.name,
          phone: input.phone,
          email: input.email ?? null,
          jerseyNumber: input.jerseyNumber ?? null,
          bats: input.bats ?? null,
          throws: input.throws ?? null,
          positions: input.positions,
          role: input.role ?? "PLAYER",
        },
        select: playerSelect,
      });
      return toPlayer(row);
    } catch (error) {
      rethrowUnique(error);
    }
  }

  async update(id: string, input: UpdatePlayerInput): Promise<Player> {
    const data: Prisma.PlayerUpdateInput = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.phone !== undefined) data.phone = input.phone;
    if (input.email !== undefined) data.email = input.email;
    if (input.jerseyNumber !== undefined) {
      data.jerseyNumber = input.jerseyNumber;
    }
    if (input.bats !== undefined) data.bats = input.bats;
    if (input.throws !== undefined) data.throws = input.throws;
    if (input.positions !== undefined) data.positions = input.positions;
    if (input.role !== undefined) data.role = input.role;
    if (input.active !== undefined) data.active = input.active;

    try {
      const row = await prisma.player.update({
        where: { id },
        data,
        select: playerSelect,
      });
      return toPlayer(row);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2025"
      ) {
        throw error;
      }
      rethrowUnique(error);
    }
  }
}
