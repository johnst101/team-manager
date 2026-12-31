import { FixedWindowRateLimiter } from "./auth/rateLimiter";
import { GroupMeNotifier } from "./integrations/groupme";
import { IcsLeagueFeed } from "./integrations/icsFeed";
import { SmtpEmailSender } from "./integrations/email";
import { PrismaGameRepository } from "./repositories/gameRepository";
import { PrismaLoginTokenRepository } from "./repositories/loginTokenRepository";
import { PrismaPlayerRepository } from "./repositories/playerRepository";
import { PrismaRsvpRepository } from "./repositories/rsvpRepository";
import { InviteService } from "./services/inviteService";
import { LoginLinkService } from "./services/loginLinkService";
import { LoginRequestService } from "./services/loginRequestService";
import { RosterService } from "./services/rosterService";
import { RsvpPromptService } from "./services/rsvpPromptService";
import { RsvpService } from "./services/rsvpService";
import { ScheduleService } from "./services/scheduleService";
import { ValidationError } from "./domain/errors";

/**
 * Composition root: wires repository implementations into services once so
 * route handlers and pages depend on contracts, not on construction details.
 */
export const playerRepository = new PrismaPlayerRepository();
export const rosterService = new RosterService(playerRepository);

export const loginTokenRepository = new PrismaLoginTokenRepository();
export const loginLinkService = new LoginLinkService(loginTokenRepository);

export const inviteService = new InviteService(rosterService, loginLinkService);

export const emailSender = new SmtpEmailSender();
export const loginRequestService = new LoginRequestService(
  playerRepository,
  loginLinkService,
  emailSender,
);

/** Per-process limiter for /api/auth/request-link. */
export const requestLinkRateLimiter = new FixedWindowRateLimiter();

export const gameRepository = new PrismaGameRepository();
export const rsvpRepository = new PrismaRsvpRepository();
export const rsvpService = new RsvpService(
  gameRepository,
  playerRepository,
  rsvpRepository,
);

const leagueIcsUrl = process.env.LEAGUE_ICS_URL?.trim() ?? "";
export const scheduleService = new ScheduleService(
  gameRepository,
  leagueIcsUrl
    ? new IcsLeagueFeed(leagueIcsUrl)
    : {
        fetchEvents: () => {
          throw new ValidationError(
            "LEAGUE_ICS_URL is not configured. Set it in .env to the league calendar feed URL.",
          );
        },
      },
  {
    teamName: process.env.TEAM_NAME ?? "",
    leagueFilter: process.env.LEAGUE_FILTER ?? "",
  },
);

export const groupMeNotifier = new GroupMeNotifier();
export const rsvpPromptService = new RsvpPromptService(
  gameRepository,
  groupMeNotifier,
  (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, ""),
);
