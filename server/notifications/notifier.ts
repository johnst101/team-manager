export interface OutboundMessage {
  text: string;
}

export interface NotifyResult {
  sent: boolean;
  skippedReason?: string;
}

/**
 * Notification channel strategy. Future channels (web push) implement the same
 * contract so services never depend on a specific provider.
 */
export interface Notifier {
  readonly channel: string;
  isConfigured(): boolean;
  send(message: OutboundMessage): Promise<NotifyResult>;
}
