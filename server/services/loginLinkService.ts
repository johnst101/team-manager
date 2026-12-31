import { generateLoginToken, hashLoginToken } from "../auth/loginToken";
import type {
  LoginTokenRepository,
} from "../repositories/loginTokenRepository";
import type { SessionUser } from "../../shared/domain";

const DEFAULT_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Issues and redeems one-time login/invite links. Raw tokens are only returned
 * at creation time; storage keeps the hash. Links expire and are single-use.
 */
export class LoginLinkService {
  constructor(
    private readonly tokens: LoginTokenRepository,
    private readonly ttlMs = DEFAULT_TTL_MS,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async createForPlayer(playerId: string): Promise<{
    token: string;
    expiresAt: Date;
  }> {
    const now = this.now();
    // Only one active link per player: issuing a new link kills older unused ones.
    await this.tokens.invalidateUnusedForPlayer(playerId, now);
    const token = generateLoginToken();
    const expiresAt = new Date(now.getTime() + this.ttlMs);
    await this.tokens.create({
      tokenHash: hashLoginToken(token),
      playerId,
      expiresAt,
    });
    return { token, expiresAt };
  }

  /** Validates a token for display on the landing page without consuming it. */
  inspect(token: string): Promise<SessionUser | null> {
    if (!token) return Promise.resolve(null);
    return this.tokens.findUserByValidToken(
      hashLoginToken(token),
      this.now(),
    );
  }

  /** One-time redemption. Returns the player, or null if invalid/expired/used. */
  consume(token: string): Promise<SessionUser | null> {
    if (!token) return Promise.resolve(null);
    return this.tokens.consume(hashLoginToken(token), this.now());
  }
}
