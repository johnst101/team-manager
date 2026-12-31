import type { EmailSender } from "../integrations/email";
import type { PlayerRepository } from "../repositories/playerRepository";
import type { LoginLinkService } from "./loginLinkService";

/**
 * Self-service login link requests: if the email belongs to an active player
 * (any role) with that email on file, a one-time link is emailed to it.
 * Callers must always return a generic response to avoid account enumeration.
 */
export class LoginRequestService {
  constructor(
    private readonly players: PlayerRepository,
    private readonly links: LoginLinkService,
    private readonly email: EmailSender,
  ) {}

  async requestLink(emailInput: string, baseUrl: string): Promise<void> {
    const email = emailInput.trim().toLowerCase();
    if (!email) return;

    const player = await this.players.findByEmail(email);
    if (!player || !player.active || !player.email || !player.email.includes("@")) {
      return;
    }

    const { token, expiresAt } = await this.links.createForPlayer(player.id);
    const url = `${baseUrl.replace(/\/$/, "")}/auth/link/${token}`;
    await this.email.send({
      to: player.email,
      subject: "Team Manager login link",
      text: [
        `Hi ${player.name},`,
        "",
        `Use this one-time link to sign in (expires ${expiresAt.toUTCString()}):`,
        url,
        "",
        "If you didn't request this, you can safely ignore this email.",
      ].join("\n"),
    });
  }
}
