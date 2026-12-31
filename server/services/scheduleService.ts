import type { GameStatus } from "../../shared/domain";
import { NotFoundError, ValidationError } from "../domain/errors";
import type { Game, GameRepository } from "../repositories/gameRepository";

export interface RawCalendarEvent {
  uid: string;
  summary: string;
  description: string;
  location: string;
  startsAt: Date;
  endsAt: Date | null;
  cancelled: boolean;
}

/** Port for the league calendar feed; implemented by the ICS integration. */
export interface LeagueFeed {
  fetchEvents(): Promise<RawCalendarEvent[]>;
}

export interface ScheduleConfig {
  /** Our team's name as it appears on the league calendar. */
  teamName: string;
  /** Optional substring filter on the event DESCRIPTION (league/season). */
  leagueFilter?: string | null;
}

export interface SyncResult {
  fetched: number;
  matched: number;
  created: number;
  updated: number;
  unchanged: number;
  skipped: number;
}

export interface ManualGameInput {
  opponent?: string | null;
  isHome?: unknown;
  startsAt?: unknown;
  endsAt?: unknown;
  location?: unknown;
  league?: unknown;
  notes?: unknown;
}

export class ScheduleService {
  constructor(
    private readonly games: GameRepository,
    private readonly feed: LeagueFeed,
    private readonly config: ScheduleConfig,
  ) {}

  listUpcoming(now: Date = new Date()): Promise<Game[]> {
    return this.games.findAllUpcoming(now);
  }

  async getGame(id: string): Promise<Game> {
    const game = await this.games.findById(id);
    if (!game) throw new NotFoundError("Game not found.");
    return game;
  }

  async createManualGame(input: ManualGameInput): Promise<Game> {
    const opponent =
      typeof input.opponent === "string" ? input.opponent.trim() : "";
    if (!opponent) throw new ValidationError("Opponent is required.");

    const isHome = input.isHome === undefined ? true : input.isHome;
    if (typeof isHome !== "boolean") {
      throw new ValidationError("Choose home or away.");
    }

    const startsAt = parseDate(input.startsAt);
    if (!startsAt) throw new ValidationError("Enter a valid game date and time.");

    const endsAt = parseOptionalDate(input.endsAt);
    if (endsAt && endsAt <= startsAt) {
      throw new ValidationError("End time must be after start time.");
    }

    return this.games.create({
      source: "MANUAL",
      status: "SCHEDULED",
      summary: `${isHome ? "vs." : "@"} ${opponent}`,
      awayTeam: isHome ? opponent : "Us",
      homeTeam: isHome ? "Us" : opponent,
      opponent,
      isHome,
      location: parseOptionalText(input.location, "Location"),
      league: parseOptionalText(input.league, "League"),
      notes: parseOptionalText(input.notes, "Notes"),
      startsAt,
      endsAt,
    });
  }

  async deleteManualGame(id: string): Promise<void> {
    const game = await this.getGame(id);
    if (game.source !== "MANUAL") {
      throw new ValidationError(
        "Only manually added games can be deleted. League games are managed by the calendar feed.",
      );
    }
    await this.games.delete(id);
  }

  /**
   * Idempotent league-feed sync: fetch events -> filter to our team/league ->
   * upsert by iCal UID (updates schedule changes and CANCELLED status).
   */
  async syncFeed(): Promise<SyncResult> {
    const teamName = this.config.teamName.trim();
    if (!teamName) {
      throw new ValidationError(
        "TEAM_NAME is not configured. Set it in .env to your team's name on the league calendar.",
      );
    }

    const events = await this.feed.fetchEvents();
    const result: SyncResult = {
      fetched: events.length,
      matched: 0,
      created: 0,
      updated: 0,
      unchanged: 0,
      skipped: 0,
    };

    const teamKey = teamName.toLowerCase();
    const leagueFilter = this.config.leagueFilter?.trim().toLowerCase() || null;

    for (const event of events) {
      const teams = splitTeams(event.summary);
      if (!teams) {
        result.skipped++;
        continue;
      }

      const awayKey = teams.awayTeam.toLowerCase();
      const homeKey = teams.homeTeam.toLowerCase();
      if (awayKey !== teamKey && homeKey !== teamKey) continue;

      if (leagueFilter && !event.description.toLowerCase().includes(leagueFilter)) {
        continue;
      }

      result.matched++;
      const isHome = homeKey === teamKey;
      const opponent = isHome ? teams.awayTeam : teams.homeTeam;
      const status: GameStatus = event.cancelled ? "CANCELLED" : "SCHEDULED";
      const fields = {
        summary: event.summary,
        awayTeam: teams.awayTeam,
        homeTeam: teams.homeTeam,
        opponent,
        isHome,
        location: event.location || null,
        league: event.description || null,
        startsAt: event.startsAt,
        endsAt: event.endsAt,
        status,
      };

      const existing = await this.games.findByExternalUid(event.uid);
      if (!existing) {
        await this.games.create({
          externalUid: event.uid,
          source: "LEAGUE_FEED",
          ...fields,
        });
        result.created++;
        continue;
      }

      if (!hasChanges(existing, fields)) {
        result.unchanged++;
        continue;
      }
      await this.games.update(existing.id, fields);
      result.updated++;
    }

    return result;
  }
}

function splitTeams(summary: string): { awayTeam: string; homeTeam: string } | null {
  const parts = summary.split(/\s+vs\.?\s+/i);
  if (parts.length !== 2) return null;
  const awayTeam = parts[0]?.trim() ?? "";
  const homeTeam = parts[1]?.trim() ?? "";
  if (!awayTeam || !homeTeam) return null;
  return { awayTeam, homeTeam };
}

interface SyncedGameFields {
  summary: string;
  awayTeam: string;
  homeTeam: string;
  opponent: string;
  isHome: boolean;
  location: string | null;
  league: string | null;
  startsAt: Date;
  endsAt: Date | null;
  status: GameStatus;
}

function hasChanges(existing: Game, fields: SyncedGameFields): boolean {
  return (
    existing.summary !== fields.summary ||
    existing.awayTeam !== fields.awayTeam ||
    existing.homeTeam !== fields.homeTeam ||
    existing.opponent !== fields.opponent ||
    existing.isHome !== fields.isHome ||
    existing.location !== fields.location ||
    existing.league !== fields.league ||
    existing.startsAt.getTime() !== fields.startsAt.getTime() ||
    (existing.endsAt?.getTime() ?? null) !== (fields.endsAt?.getTime() ?? null) ||
    existing.status !== fields.status
  );
}

function parseDate(value: unknown): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value !== "string" || !value.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseOptionalDate(value: unknown): Date | null {
  if (value === undefined || value === null || value === "") return null;
  const date = parseDate(value);
  if (!date) throw new ValidationError("Enter a valid end time.");
  return date;
}

function parseOptionalText(value: unknown, label: string): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") {
    throw new ValidationError(`${label} must be text.`);
  }
  return value.trim() || null;
}
