import type { Player } from "../repositories/playerRepository";
import type { LoginLinkService } from "./loginLinkService";
import type { RosterService } from "./rosterService";

export interface IssuedInvitation {
  player: Player;
  /** Relative auth path, e.g. `/auth/link/<token>`. Build the absolute URL with the app origin. */
  path: string;
  expiresAt: Date;
}

/** Coordinates player records with one-time login/invite links. */
export class InviteService {
  constructor(
    private readonly roster: RosterService,
    private readonly links: LoginLinkService,
  ) {}

  /** Creates a minimal player row (name + phone) and returns its invite link. */
  async inviteNewPlayer(input: {
    name?: string | null;
    phone?: string | null;
  }): Promise<IssuedInvitation> {
    const player = await this.roster.invitePlayer(input);
    const link = await this.links.createForPlayer(player.id);
    return {
      player,
      path: `/auth/link/${link.token}`,
      expiresAt: link.expiresAt,
    };
  }

  /** Issues a fresh login link for an existing roster player. */
  async createLoginLink(playerId: string): Promise<{
    path: string;
    expiresAt: Date;
  }> {
    await this.roster.getPlayer(playerId);
    const link = await this.links.createForPlayer(playerId);
    return { path: `/auth/link/${link.token}`, expiresAt: link.expiresAt };
  }
}
