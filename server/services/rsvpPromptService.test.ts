import { describe, expect, it, vi } from "vitest";
import type { Notifier, NotifyResult } from "../notifications/notifier";
import type { Game } from "../repositories/gameRepository";
import { FakeGameRepository } from "../test/fakeGameRepository";
import { RsvpPromptService } from "./rsvpPromptService";

const NOW = new Date("2027-05-01T12:00:00Z");

function game(overrides: Partial<Game> = {}): Game {
  return {
    id: "g1",
    externalUid: null,
    source: "MANUAL",
    status: "SCHEDULED",
    summary: "vs. Rivals",
    awayTeam: "Rivals",
    homeTeam: "Us",
    opponent: "Rivals",
    isHome: true,
    location: "Field 1",
    league: null,
    startsAt: new Date("2027-05-03T23:00:00Z"),
    endsAt: null,
    notes: null,
    rsvpPromptSentAt: null,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

class FakeNotifier implements Notifier {
  readonly channel = "fake";
  readonly sent: string[] = [];
  constructor(private readonly configured = true) {}
  isConfigured(): boolean {
    return this.configured;
  }
  send(message: { text: string }): Promise<NotifyResult> {
    if (!this.configured) {
      return Promise.resolve({
        sent: false,
        skippedReason: "GroupMe is not configured (set GROUPME_BOT_ID).",
      });
    }
    this.sent.push(message.text);
    return Promise.resolve({ sent: true });
  }
}

async function setup(games: Game[], configured = true) {
  const repo = new FakeGameRepository();
  for (const g of games) repo.seed(g);
  const notifier = new FakeNotifier(configured);
  const service = new RsvpPromptService(repo, notifier, "https://team.example/", () => NOW);
  return { repo, notifier, service };
}

describe("RsvpPromptService", () => {
  it("builds a GroupMe prompt with matchup, time, location, and game link", async () => {
    const { service } = await setup([game()]);
    const text = service.buildMessage(game());
    expect(text).toContain("vs Rivals");
    expect(text).toContain("Field 1");
    expect(text).toContain("https://team.example/schedule/g1");
  });

  it("sendDuePrompts sends only upcoming un-prompted games within the window and marks them", async () => {
    const due = game({ id: "due" });
    const far = game({ id: "far", startsAt: new Date("2027-05-20T23:00:00Z") });
    const past = game({ id: "past", startsAt: new Date("2027-04-20T23:00:00Z") });
    const already = game({ id: "already", rsvpPromptSentAt: new Date() });
    const cancelled = game({ id: "cancelled", status: "CANCELLED" });
    const { repo, notifier, service } = await setup([due, far, past, already, cancelled]);

    const result = await service.sendDuePrompts(4);
    expect(result).toEqual({ sent: 1, skipped: 0 });
    expect(notifier.sent).toHaveLength(1);
    expect(notifier.sent[0]).toContain("https://team.example/schedule/due");
    expect((await repo.findById("due"))?.rsvpPromptSentAt).toEqual(NOW);
    expect((await repo.findById("far"))?.rsvpPromptSentAt).toBeNull();
  });

  it("skips without marking when the notifier is not configured", async () => {
    const { repo, service } = await setup([game()], false);
    const result = await service.sendDuePrompts(4);
    expect(result).toEqual({ sent: 0, skipped: 1 });
    expect((await repo.findById("g1"))?.rsvpPromptSentAt).toBeNull();
  });

  it("sendPrompt rejects cancelled games and reports skipped when unconfigured", async () => {
    const cancelled = await setup([game({ status: "CANCELLED" })]);
    await expect(cancelled.service.sendPrompt("g1")).rejects.toThrow(
      "Cannot send an RSVP prompt for a cancelled game.",
    );

    const { repo, service } = await setup([game()], false);
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const result = await service.sendPrompt("g1");
    expect(result.sent).toBe(false);
    expect(result.skippedReason).toContain("GROUPME_BOT_ID");
    expect((await repo.findById("g1"))?.rsvpPromptSentAt).toBeNull();
    spy.mockRestore();
  });
});
