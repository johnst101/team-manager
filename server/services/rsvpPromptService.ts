import { formatGameDateTime } from "../../shared/format";
import { NotFoundError, ValidationError } from "../domain/errors";
import type { Notifier } from "../notifications/notifier";
import type { Game, GameRepository } from "../repositories/gameRepository";

/**
 * Sends RSVP prompts to the configured notification channel and marks games
 * with rsvpPromptSentAt so automatic prompts are only sent once.
 */
export class RsvpPromptService {
  constructor(
    private readonly games: GameRepository,
    private readonly notifier: Notifier,
    private readonly baseUrl: string,
    private readonly now: () => Date = () => new Date(),
  ) {}

  buildMessage(game: Game): string {
    const title = game.isHome ? `vs ${game.opponent}` : `@ ${game.opponent}`;
    const when = formatGameDateTime(game.startsAt);
    const where = game.location ? ` at ${game.location}` : "";
    const link = `${this.baseUrl.replace(/\/$/, "")}/schedule/${game.id}`;
    return `⚾ ${title} — ${when}${where}\nAre you in? RSVP here: ${link}`;
  }

  async sendPrompt(
    gameId: string,
  ): Promise<{ sent: boolean; skippedReason?: string }> {
    const game = await this.games.findById(gameId);
    if (!game) throw new NotFoundError("Game not found.");
    if (game.status === "CANCELLED") {
      throw new ValidationError("Cannot send an RSVP prompt for a cancelled game.");
    }
    return this.sendGamePrompt(game);
  }

  /**
   * Sends prompts for scheduled games without rsvpPromptSentAt that start
   * within `windowDays`. Idempotent: only successfully sent prompts mark the game.
   */
  async sendDuePrompts(
    windowDays = 4,
  ): Promise<{ sent: number; skipped: number }> {
    const now = this.now();
    const windowEnd = new Date(now.getTime() + windowDays * 24 * 60 * 60 * 1000);
    const due = await this.games.findNeedingRsvpPrompt(now, windowEnd);
    if (due.length === 0) return { sent: 0, skipped: 0 };

    if (!this.notifier.isConfigured()) {
      console.warn(
        `[groupme] not configured; skipped ${due.length} due RSVP prompt(s).`,
      );
      return { sent: 0, skipped: due.length };
    }

    let sent = 0;
    let skipped = 0;
    for (const game of due) {
      const result = await this.sendGamePrompt(game);
      if (result.sent) sent++;
      else skipped++;
    }
    return { sent, skipped };
  }

  private async sendGamePrompt(
    game: Game,
  ): Promise<{ sent: boolean; skippedReason?: string }> {
    const result = await this.notifier.send({ text: this.buildMessage(game) });
    if (result.sent) {
      await this.games.markRsvpPromptSent(game.id, this.now());
    }
    return result;
  }
}
