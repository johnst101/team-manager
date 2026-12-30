import type { PasswordHasher } from "../auth/passwordHasher";
import type { PlayerRepository, Role } from "../repositories/playerRepository";

export interface AuthenticatedUser {
  id: string;
  name: string;
  role: Role;
}

/** Credential verification use-cases. Framework-free and unit-testable. */
export class AuthService {
  constructor(
    private readonly players: PlayerRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  /**
   * Verifies email + password. Returns the user only when the player exists,
   * is active, has a password set, and the password matches.
   */
  async login(email: string, password: string): Promise<AuthenticatedUser | null> {
    const normalized = email.trim().toLowerCase();
    if (!normalized || !password) return null;

    const record = await this.players.findAuthByEmail(normalized);
    if (!record || !record.active || !record.passwordHash) return null;

    const valid = await this.hasher.verify(password, record.passwordHash);
    if (!valid) return null;

    return { id: record.id, name: record.name, role: record.role };
  }
}
