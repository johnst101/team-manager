import { describe, expect, it } from "vitest";
import { FakeGameRepository } from "../test/fakeGameRepository";
import {
  ScheduleService,
  type LeagueFeed,
  type RawCalendarEvent,
  type ScheduleConfig,
} from "./scheduleService";

function event(overrides: Partial<RawCalendarEvent> = {}): RawCalendarEvent {
  return {
    uid: "uid-1",
    summary: "Rivals vs. Sluggers",
    description: "Thursday Men's Softball",
    location: "Field 1",
    startsAt: new Date("2027-05-01T23:00:00Z"),
    endsAt: new Date("2027-05-02T00:30:00Z"),
    cancelled: false,
    ...overrides,
  };
}

function setup(events: RawCalendarEvent[], config: ScheduleConfig = { teamName: "Sluggers" }) {
  const games = new FakeGameRepository();
  const feed: LeagueFeed = { fetchEvents: () => Promise.resolve(events) };
  return { games, service: new ScheduleService(games, feed, config) };
}

describe("ScheduleService.syncFeed", () => {
  it("creates games for our team, determining home/away and opponent", async () => {
    const { games, service } = setup([
      event({ uid: "home", summary: "Rivals vs. Sluggers" }),
      event({ uid: "away", summary: "Sluggers vs. Rivals", startsAt: new Date("2027-05-08T23:00:00Z") }),
    ]);
    const result = await service.syncFeed();
    expect(result).toMatchObject({ fetched: 2, matched: 2, created: 2 });

    const saved = games.read();
    const home = saved.find((g) => g.externalUid === "home")!;
    expect(home).toMatchObject({ isHome: true, opponent: "Rivals", source: "LEAGUE_FEED" });
    const away = saved.find((g) => g.externalUid === "away")!;
    expect(away).toMatchObject({ isHome: false, opponent: "Rivals" });
  });

  it("skips other teams, unparseable summaries, and league-filter mismatches", async () => {
    const { service } = setup(
      [
        event({ uid: "other", summary: "Cats vs. Dogs" }),
        event({ uid: "bad", summary: "No matchup separator" }),
        event({ uid: "wrong-league", summary: "Sluggers vs. Rivals", description: "Volleyball" }),
      ],
      { teamName: "Sluggers", leagueFilter: "Softball" },
    );
    const result = await service.syncFeed();
    expect(result).toMatchObject({ fetched: 3, matched: 0, created: 0, skipped: 1 });
  });

  it("is idempotent: re-running leaves unchanged games untouched", async () => {
    const { service } = setup([event()]);
    await service.syncFeed();
    const second = await service.syncFeed();
    expect(second).toMatchObject({ matched: 1, created: 0, updated: 0, unchanged: 1 });
  });

  it("updates changed times/locations and cancellation status", async () => {
    const repo = new FakeGameRepository();
    const initialFeed: LeagueFeed = { fetchEvents: () => Promise.resolve([event()]) };
    const service = new ScheduleService(repo, initialFeed, { teamName: "Sluggers" });
    await service.syncFeed();

    const changedFeed: LeagueFeed = {
      fetchEvents: () =>
        Promise.resolve([
          event({
            startsAt: new Date("2027-05-02T01:00:00Z"),
            location: "Field 2",
            cancelled: true,
          }),
        ]),
    };
    const syncAgain = new ScheduleService(repo, changedFeed, { teamName: "Sluggers" });
    const result = await syncAgain.syncFeed();
    expect(result).toMatchObject({ matched: 1, updated: 1 });
    const [game] = repo.read();
    expect(game.status).toBe("CANCELLED");
    expect(game.location).toBe("Field 2");
  });

  it("requires TEAM_NAME to be configured", async () => {
    const { service } = setup([event()], { teamName: "  " });
    await expect(service.syncFeed()).rejects.toThrow("TEAM_NAME is not configured");
  });

  it("matches team names case-insensitively", async () => {
    const { service } = setup([event({ summary: "rivals VS. SLUGGERS" })]);
    const result = await service.syncFeed();
    expect(result.matched).toBe(1);
  });
});

describe("ScheduleService manual games", () => {
  it("creates a manual game with normalized fields", async () => {
    const { games, service } = setup([]);
    const game = await service.createManualGame({
      opponent: "  Rivals ",
      isHome: false,
      startsAt: "2027-06-01T23:00:00Z",
      endsAt: "2027-06-02T00:30:00Z",
      location: " Field 2 ",
      notes: " Bring water ",
    });
    expect(game).toMatchObject({
      source: "MANUAL",
      status: "SCHEDULED",
      opponent: "Rivals",
      isHome: false,
      summary: "@ Rivals",
      location: "Field 2",
      notes: "Bring water",
    });
    expect(games.read()).toHaveLength(1);
  });

  it("validates opponent, dates, and end-after-start", async () => {
    const { service } = setup([]);
    await expect(service.createManualGame({ startsAt: "2027-06-01T23:00:00Z" })).rejects.toThrow("Opponent is required.");
    await expect(service.createManualGame({ opponent: "X", startsAt: "nope" })).rejects.toThrow("Enter a valid game date and time.");
    await expect(
      service.createManualGame({
        opponent: "X",
        startsAt: "2027-06-01T23:00:00Z",
        endsAt: "2027-06-01T22:00:00Z",
      }),
    ).rejects.toThrow("End time must be after start time.");
  });

  it("only deletes manual games", async () => {
    const { service } = setup([event()]);
    await service.syncFeed();
    const feedGame = (await service.listUpcoming(new Date("2020-01-01")))[0];
    await expect(service.deleteManualGame(feedGame.id)).rejects.toThrow(
      "Only manually added games can be deleted",
    );

    const manual = await service.createManualGame({
      opponent: "Rivals",
      startsAt: "2027-06-01T23:00:00Z",
    });
    await service.deleteManualGame(manual.id);
    await expect(service.getGame(manual.id)).rejects.toThrow("Game not found");
  });
});
