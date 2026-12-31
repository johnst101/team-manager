import {
  BATTING_SIDES,
  MIN_POSITION_PREFERENCES,
  POSITIONS,
  ROLES,
  THROWING_HANDS,
  type BattingSide,
  type Position,
  type Role,
  type ThrowingHand,
} from "../../shared/domain";
import { normalizePhoneNumber } from "../../shared/phone";
import { NotFoundError, ValidationError } from "../domain/errors";
import type {
  Player,
  PlayerRepository,
  UpdatePlayerInput,
} from "../repositories/playerRepository";

/** Loose input accepted from HTTP/forms; every field is validated here. */
export interface PlayerInput {
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  jerseyNumber?: number | string | null;
  bats?: string | null;
  throws?: string | null;
  positions?: string[] | null;
  role?: string | null;
  active?: unknown;
}

/** Roster use-cases. All roster business rules live here, not in routes or repositories. */
export class RosterService {
  constructor(private readonly players: PlayerRepository) {}

  listPlayers(): Promise<Player[]> {
    return this.players.findAllActive();
  }

  listInactivePlayers(): Promise<Player[]> {
    return this.players.findAllInactive();
  }

  async getPlayer(id: string): Promise<Player> {
    const player = await this.players.findById(id);
    if (!player) {
      throw new NotFoundError("Player not found.");
    }
    return player;
  }

  /** Manager add: full profile, requires at least 2 ranked positions. */
  async addPlayer(input: PlayerInput): Promise<Player> {
    const name = validateName(input.name);
    const phone = validatePhone(input.phone);
    const positions = validatePositions(input.positions, {
      required: true,
    });
    return this.players.create({
      name,
      phone,
      email: validateEmail(input.email),
      jerseyNumber: validateJerseyNumber(input.jerseyNumber),
      bats: validateBats(input.bats),
      throws: validateThrows(input.throws),
      positions,
      role: input.role === undefined ? "PLAYER" : validateRole(input.role),
    });
  }

  /**
   * Creates a minimal roster row for a manager-issued invitation. The invited
   * player fills in contact info and position preferences after signing in.
   */
  async invitePlayer(input: { name?: string | null; phone?: string | null }): Promise<Player> {
    return this.players.create({
      name: validateName(input.name),
      phone: validatePhone(input.phone),
      positions: [],
    });
  }

  /** Manager/co-manager update: any provided field is validated and applied. */
  async updatePlayer(
    id: string,
    input: PlayerInput,
    actorId?: string,
  ): Promise<Player> {
    await this.getPlayer(id);
    if (actorId && id === actorId && input.active === false) {
      throw new ValidationError("You can't deactivate your own account.");
    }
    return this.players.update(id, this.buildUpdate(input, true));
  }

  /** Player self-service update: can never change role or active status. */
  async updateOwnProfile(id: string, input: PlayerInput): Promise<Player> {
    await this.getPlayer(id);
    return this.players.update(id, this.buildUpdate(input, false));
  }

  /**
   * Permanently deletes a player. The player must be re-invited to return.
   * Managers cannot delete their own account (prevents locking everyone out).
   */
  async deletePlayer(id: string, actorId: string): Promise<void> {
    if (id === actorId) {
      throw new ValidationError("You can't delete your own account.");
    }
    await this.getPlayer(id);
    await this.players.delete(id);
  }

  private buildUpdate(
    input: PlayerInput,
    allowRoleAndActive: boolean,
  ): UpdatePlayerInput {
    const update: UpdatePlayerInput = {};
    if (input.name !== undefined) update.name = validateName(input.name);
    if (input.phone !== undefined) update.phone = validatePhone(input.phone);
    if (input.email !== undefined) update.email = validateEmail(input.email);
    if (input.jerseyNumber !== undefined) {
      update.jerseyNumber = validateJerseyNumber(input.jerseyNumber);
    }
    if (input.bats !== undefined) update.bats = validateBats(input.bats);
    if (input.throws !== undefined) update.throws = validateThrows(input.throws);
    if (input.positions !== undefined) {
      update.positions = validatePositions(input.positions, { required: true });
    }
    if (allowRoleAndActive) {
      if (input.role !== undefined) update.role = validateRole(input.role);
      if (input.active !== undefined) {
        if (typeof input.active !== "boolean") {
          throw new ValidationError("Active must be true or false.");
        }
        update.active = input.active;
      }
    }
    return update;
  }
}

function validateName(value: string | null | undefined): string {
  const name = typeof value === "string" ? value.trim() : "";
  if (!name) throw new ValidationError("Player name is required.");
  return name;
}

function validatePhone(value: string | null | undefined): string {
  const phone = typeof value === "string" ? value.trim() : "";
  if (!phone) throw new ValidationError("Phone number is required.");
  const normalized = normalizePhoneNumber(phone);
  if (!normalized) {
    throw new ValidationError("Enter a 10-digit phone number.");
  }
  return normalized;
}

function validateEmail(value: string | null | undefined): string | null {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!email) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ValidationError("Invalid email address.");
  }
  return email;
}

function validateJerseyNumber(
  value: number | string | null | undefined,
): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 99) {
    throw new ValidationError(
      "Jersey number must be a whole number between 0 and 99.",
    );
  }
  return parsed;
}

function validateBats(value: string | null | undefined): BattingSide | null {
  if (value === null || value === undefined || value === "") return null;
  const normalized = String(value).trim().toUpperCase();
  if (!BATTING_SIDES.includes(normalized as BattingSide)) {
    throw new ValidationError("Bats must be R, L, or S.");
  }
  return normalized as BattingSide;
}

function validateThrows(value: string | null | undefined): ThrowingHand | null {
  if (value === null || value === undefined || value === "") return null;
  const normalized = String(value).trim().toUpperCase();
  if (!THROWING_HANDS.includes(normalized as ThrowingHand)) {
    throw new ValidationError("Throws must be R or L.");
  }
  return normalized as ThrowingHand;
}

function validateRole(value: string | null | undefined): Role {
  if (value === null || value === undefined) {
    throw new ValidationError("Invalid role.");
  }
  if (!ROLES.includes(value as Role)) {
    throw new ValidationError("Invalid role.");
  }
  return value as Role;
}

function validatePositions(
  value: string[] | null | undefined,
  options: { required: boolean },
): Position[] {
  if (value === null || value === undefined) {
    if (options.required) {
      throw new ValidationError(
        `Select at least ${MIN_POSITION_PREFERENCES} positions.`,
      );
    }
    return [];
  }
  if (!Array.isArray(value)) {
    throw new ValidationError("Positions must be a list.");
  }
  const seen = new Set<string>();
  const positions: Position[] = [];
  for (const raw of value) {
    const position = typeof raw === "string" ? raw.trim().toUpperCase() : "";
    if (!POSITIONS.includes(position as Position)) {
      throw new ValidationError(`Invalid position: ${String(raw)}.`);
    }
    if (seen.has(position)) {
      throw new ValidationError("Each position may only be selected once.");
    }
    seen.add(position);
    positions.push(position as Position);
  }
  if (positions.length < MIN_POSITION_PREFERENCES) {
    throw new ValidationError(
      `Select at least ${MIN_POSITION_PREFERENCES} positions.`,
    );
  }
  return positions;
}
