import type {
  Notifier,
  NotifyResult,
  OutboundMessage,
} from "../notifications/notifier";

const GROUPME_BOT_POST_URL = "https://api.groupme.com/v3/bots/post";

export interface GroupMeNotifierOptions {
  botId?: string;
  fetchImpl?: typeof fetch;
}

/** GroupMe bot notifier (outbound group messages only). */
export class GroupMeNotifier implements Notifier {
  readonly channel = "groupme";
  private readonly botId: string | undefined;
  private readonly fetchImpl: typeof fetch;

  constructor(options: GroupMeNotifierOptions = {}) {
    this.botId =
      options.botId ??
      (process.env.GROUPME_BOT_ID?.trim() || undefined);
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  isConfigured(): boolean {
    return Boolean(this.botId);
  }

  async send(message: OutboundMessage): Promise<NotifyResult> {
    if (!this.botId) {
      console.warn(
        "[groupme] GROUPME_BOT_ID is not set; skipping outbound message.",
      );
      return {
        sent: false,
        skippedReason: "GroupMe is not configured (set GROUPME_BOT_ID).",
      };
    }

    const response = await this.fetchImpl(GROUPME_BOT_POST_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bot_id: this.botId, text: message.text }),
    });
    if (!response.ok) {
      throw new Error(`GroupMe bot post failed (${response.status}).`);
    }
    return { sent: true };
  }
}
