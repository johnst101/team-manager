import { afterEach, describe, expect, it, vi } from "vitest";
import { GroupMeNotifier } from "./groupme";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("GroupMeNotifier", () => {
  it("posts the message text with the bot id", async () => {
    const fetchImpl = vi.fn(async () => new Response(null, { status: 202 }));
    const notifier = new GroupMeNotifier({
      botId: "bot-123",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(notifier.isConfigured()).toBe(true);

    const result = await notifier.send({ text: "hello team" });
    expect(result).toEqual({ sent: true });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.groupme.com/v3/bots/post");
    expect(JSON.parse(String(init.body))).toEqual({
      bot_id: "bot-123",
      text: "hello team",
    });
  });

  it("no-ops with a warning when GROUPME_BOT_ID is unset", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchImpl = vi.fn();
    const notifier = new GroupMeNotifier({
      botId: "",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(notifier.isConfigured()).toBe(false);

    const result = await notifier.send({ text: "hello" });
    expect(result.sent).toBe(false);
    expect(result.skippedReason).toContain("GROUPME_BOT_ID");
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalled();
  });

  it("throws on non-ok GroupMe responses", async () => {
    const notifier = new GroupMeNotifier({
      botId: "bot-123",
      fetchImpl: (async () => new Response(null, { status: 500 })) as unknown as typeof fetch,
    });
    await expect(notifier.send({ text: "hello" })).rejects.toThrow(
      "GroupMe bot post failed (500)",
    );
  });
});
