# ADR 0005: Schedule sync, RSVP, and GroupMe prompts

Status: accepted

## Context

The league feed (`http://tmsdln.com/34ckx`) resolves to a Teamsideline iCal
endpoint for the whole city calendar. Events are `SUMMARY: Away Team vs. Home
Team`, `DESCRIPTION` (league/season/sport), `LOCATION`, `UID`, `DTSTART`/`DTEND`
(UTC), with no `STATUS` in the current data. Our league/team name isn't decided
yet, so filtering must be configurable. Players need a low-friction way to say
whether they're coming; prompts go to the GroupMe group chat (outbound bot API).

## Decision

- **Models**: `Game` (`externalUid` unique nullable for feed sync, `source`
  LEAGUE_FEED/MANUAL, `status` SCHEDULED/CANCELLED, `opponent`, `isHome`,
  `summary`, teams, location, league, startsAt/endsAt, notes, `rsvpPromptSentAt`);
  `Rsvp` unique on `(gameId, playerId)` with status GOING/NOT_GOING.
- **Pipe**: parser (`parseIcs`) is pure and dependency-free (folding, escapes,
  UTC dates, CANCELLED); fetch sets a UA; `ScheduleService` filters by
  `TEAM_NAME` (case-insensitive exact) and optional `LEAGUE_FILTER` and upserts
  by UID — no auto-cancellation for missing events (a transient feed issue must
  not cancel games). Manual games only deletable via API; ICS games belong to feed.
- **RSVP**: signed-in active players choose GOING/NOT_GOING per game; cancelled
  games reject RSVPs. Managers see non-responders on the game detail page.
  (One-tap signed links without login are deferred; session lasts 30 days.)
- **Notifications**: `Notifier` strategy; `GroupMeNotifier` uses `GROUPME_BOT_ID`
  and no-ops with a warning when unset. `RsvpPromptService` marks
  `rsvpPromptSentAt` only on successful send, so retries are safe; manager can
  also send on demand (e.g. resend/reminder).
- **Jobs**: in-process timer started from `instrumentation.ts` (idempotent start,
  unref'd, single-container assumption). Sync runs only when `LEAGUE_ICS_URL` is
  configured; missing `TEAM_NAME` logs a warning. Defaults: sync every 30 min,
  prompt games within 4 days.

## Consequences

- Feed games with changed times/locations are updated in place; change-driven
  push notifications are still future work (sync computes updates; no diff event
  emitted yet).
- Until the team/league is chosen, set `TEAM_NAME` (and optionally
  `LEAGUE_FILTER`) in `.env` or use manual games; sync returns an actionable 400
  if `TEAM_NAME` or `LEAGUE_ICS_URL` is missing.
- GroupMe bot messages can't receive replies; RSVP always happens via the app
  link. Web push will implement the same `Notifier` interface later.
- In-memory scheduler and rate limiter assume one app container (matches EC2
  compose setup); revisit if horizontally scaled.
