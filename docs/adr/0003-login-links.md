# ADR 0003: Passwordless login links

Status: accepted (replaces the password login from ADR 0002)

## Context

Players will forget individual passwords, email is optional, and GroupMe bots
cannot DM individuals (so they cannot deliver login links privately). Players
are adults on a small rec team; a manager adding or inviting players is the
normal onboarding path. We want simple player access with reasonable security,
no per-message SMS costs, and no Twilio/A2P registration overhead.

## Decision

- **Manager-issued one-time links** are the only login mechanism. No passwords,
  no Auth.js/NextAuth, no external identity or email/SMS provider.
- `LoginToken` stores `tokenHash` (SHA-256 of 32 random bytes), `playerId`,
  `expiresAt` (+7 days), `usedAt` (null until consumed). Raw token only exists in
  the link shown to the manager.
- Link landing `GET /auth/link/[token]` inspects the token without consuming it
  (protects against chat link-preview scanners). Sign-in happens only on button
  tap → `POST /api/auth/link`, which atomically flips `usedAt` via `updateMany`
  where `usedAt is null and expiresAt > now and player.active` (single use,
  race-safe), then sets the signed session cookie.
- Managers/co-managers issue links for existing players (`/api/players/[id]/login-link`)
  or invite a new player by name + phone (`/api/players/invites`) which creates a
  minimal roster row plus a link the player uses to fill in their profile.
- First manager bootstrap: `pnpm db:seed` creates the manager profile from env,
  then `pnpm auth:link <email>` prints a fresh login URL (for local/SSH setup).
- Sessions remain the HS256 JWT cookie from ADR 0002, extended to 30 days.
  Losing a session: the player/manager enters their email on `/login` and gets a
  fresh link emailed to the address on file (`POST /api/auth/request-link`,
  generic response, only active players with an email on file). No email on
  file → ask a manager; break-glass → `pnpm auth:link <email>`.

## Amendment: self-service recovery

Manager sign-out originally required the terminal command to get back in. We
added an email link request on `/login` (`LoginRequestService` → `EmailSender`
SMTP adapter). Links are only sent to the address already on the player's
profile, so an attacker who knows a manager's email gains nothing.

Hardening added after a security review:

- **Production logging**: if `SMTP_HOST` is unset, non-production logs the full
  message/link for local dev; production logs only a warning (subject/recipient,
  no body/link) so login links never sit in production logs. Break-glass remains
  `pnpm auth:link <email>` on the server.
- **Rate limiting**: `FixedWindowRateLimiter` keys requests per normalized email
  (5/hour) and per client IP from `X-Forwarded-For`/`X-Real-IP` (10/hour);
  returns 429 with `Retry-After`. In-memory and per process (fine for single
  container; revisit if scaled horizontally).
- **One active link per player**: creating a login link (self-service, manager
  button, invite, or CLI) first calls `invalidateUnusedForPlayer`, marking older
  unused tokens used so old emails/links stop working.

## Consequences

- No password reset flow or password storage; `passwordHash` and bcrypt were
  removed.
- A manager is needed to re-issue a link if a player loses their session, which
  is acceptable for this team size.
- Already-issued links are not revoked when a player is deactivated (inactive
  players fail token checks) or when a new link is issued (old unused links stay
  valid until expiry).
- If self-service login ever matters, email magic links (when email exists) can
  be added later without changing the session or UI flow.
