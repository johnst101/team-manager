import { FixedWindowRateLimiter } from "./auth/rateLimiter";
import { SmtpEmailSender } from "./integrations/email";
import { PrismaLoginTokenRepository } from "./repositories/loginTokenRepository";
import { PrismaPlayerRepository } from "./repositories/playerRepository";
import { InviteService } from "./services/inviteService";
import { LoginLinkService } from "./services/loginLinkService";
import { LoginRequestService } from "./services/loginRequestService";
import { RosterService } from "./services/rosterService";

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
