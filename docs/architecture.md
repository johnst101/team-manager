# Architecture

Single Next.js app (App Router) + Postgres. PWA client; no separate backend.

## Layers

```mermaid
flowchart TD
    subgraph Client
        UI["Server/Client Components<br/>(app/)"]
    end
    subgraph Server
        C["Route handlers / server actions<br/>(app/api, thin controllers)"]
        S["Domain services<br/>(server/services/)"]
        R["Repository interfaces<br/>(server/repositories/)"]
        I["Integration adapters<br/>(server/integrations/)"]
    end
    DB[("Postgres")]
    EXT["GroupMe / Web Push / League ICS"]

    UI --> C --> S
    S --> R --> DB
    S --> I --> EXT
```

Rules:
- Controllers translate HTTP ↔ service calls. No business logic.
- Services contain all business rules; they import neither Next.js nor Prisma.
- Repositories are the only Prisma callers. Services depend on the repository
  **interfaces**, so unit tests use in-memory fakes (see `rosterService.test.ts`).
- External services sit behind adapter modules; outbound sends no-op with a
  logged warning when their env vars are unset.

## Request flow (current vertical slice: add a player)

```mermaid
sequenceDiagram
    participant B as Browser (PlayerForm)
    participant A as POST /api/players
    participant S as RosterService
    participant R as PlayerRepository
    participant D as Postgres

    B->>A: JSON { name, email?, phone?, positions? }
    A->>S: addPlayer(input)
    S->>S: validate + normalize (name, email, positions)
    S->>R: create(input)
    R->>D: INSERT player
    D-->>R: row
    R-->>S: Player
    S-->>A: Player
    A-->>B: 201 Created (or 400 with message)
```

## Auth (passwordless login links)

- Managers/co-managers issue one-time links for existing players
  (`POST /api/players/[id]/login-link`) or create an invite for a new player
  (name + phone → `POST /api/players/invites`). Links expire after 7 days.
- Token = 32 random bytes (base64url); only SHA-256 hash stored in `LoginToken`.
  `GET /auth/link/[token]` only inspects (never consumes — avoids link-preview
  scanners burning the token); the player taps a button → `POST /api/auth/link`
  atomically marks `usedAt` and sets the signed session cookie.
- Self-service login requests: `POST /api/auth/request-link` with an email sends
  a fresh one-time link to that address if an active player has it on file
  (`LoginRequestService` + `server/integrations/email.ts`), always returning the
  same generic message. SMTP env: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`,
  `SMTP_PASS`, `EMAIL_FROM`; when `SMTP_HOST` is unset the sender logs the
  message (with the link) to the server console **in non-production only** and
  sends nothing; in production it logs a warning without the link/body. Rate
  limit: 5 requests/email/hour and 10/IP/hour (in-memory fixed window, per
  process; 429 with `Retry-After`). Issuing any new link marks all earlier unused
  links for that player as used, so only one active link exists per player.
- Session: HS256 JWT (jose) in httpOnly cookie `tm_session`, 30 days, signed with
  `AUTH_SECRET` (`server/auth/sessionToken.ts` + `session.ts`). Logout clears it.
- Bootstrap first manager: `pnpm db:seed` (profile from env) then
  `pnpm auth:link <email>` prints a login URL (`APP_URL` base).
- Authorization: pure helpers in `server/auth/access.ts`. Every protected route
  handler/page calls `getSession()` and checks role server-side (401/403 or
  redirect `/login`). UI hiding is cosmetic only.
- Player self-service: any signed-in player may `PATCH /api/me` (name, phone,
  email, jersey, bats, throws, ranked positions — never role/active). Managers
  edit anyone via `PATCH /api/players/[id]` and the `/roster/[id]/edit` page.
- Roster rules (all in `RosterService`, unit-tested): phone required and
  normalized to `(555) 123-4567` via `shared/phone.ts`, email optional, positions
  ranked list of 2–10 unique values from `POSITIONS` in `shared/domain.ts`,
  jersey number 0–99 unique when set (DB unique constraint → 409
  `ConflictError`). Invited players start with no positions until they complete
  their profile.
- Removal lifecycle: **deactivate** (`PATCH active:false`) keeps the row out of
  the active roster and shows it under "Inactive players" for managers, who can
  reactivate it. **Delete** (`DELETE /api/players/[id]`) permanently removes the
  player and login tokens; returning requires a new invite. Managers cannot
  deactivate or delete their own account (lockout protection).

## Auth flow (login link)

```mermaid
sequenceDiagram
    participant M as Manager (/roster)
    participant A as API
    participant L as LoginLinkService
    participant T as LoginToken table
    participant P as Player (phone browser)

    M->>A: POST /api/players/:id/login-link
    A->>L: createForPlayer(playerId)
    L->>T: store SHA-256(token), expiresAt (+7d)
    A-->>M: path /auth/link/<raw token>
    M->>P: paste link into GroupMe/text
    P->>A: GET /auth/link/<token> (inspect only)
    P->>A: POST /api/auth/link { token } (button tap)
    A->>L: consume(token)
    L->>T: atomic updateMany usedAt where unused & unexpired
    A-->>P: Set-Cookie tm_session (signed JWT) → /me
```

Managers/co-managers issue links and edit players; every protected handler/page
verifies the session and checks role via `server/auth/access.ts`. Unauthenticated
→ 401 / redirect `/login`; wrong role → 403. See `docs/adr/0003-login-links.md`.

## Schedule & RSVP

- **Schedule pipe** (Strategy/pipe-filter): `IcsLeagueFeed` (`server/integrations/ics.ts`)
  fetches the iCal feed with a `User-Agent` (Teamsideline sits behind Cloudflare),
  unfolds lines, parses VEVENTs (`SUMMARY: Away vs. Home`, `DESCRIPTION`, `LOCATION`,
  `UID`, `DTSTART`/`DTEND`, `STATUS:CANCELLED`). `ScheduleService.syncFeed()` filters
  events to `TEAM_NAME` (case-insensitive exact team match) and optional
  `LEAGUE_FILTER` substring on DESCRIPTION, then upserts by `externalUid` (iCal UID).
  Idempotent: unchanged events are not rewritten; changed times/locations/status
  are updated; cancelled feed events become `CANCELLED`.
- Manual games (`source: MANUAL`, no `externalUid`) can be added/deleted by
  managers; feed games cannot be deleted in-app (managed by the calendar).
- **RSVP**: each active player can set `GOING`/`NOT_GOING` per non-cancelled game
  (`POST /api/games/[id]/rsvp`); one row per (game, player), changeable.
  `/schedule` lists upcoming games with counts; `/schedule/[id]` has one-tap RSVP,
  Going/Not going lists, and manager-only "No response yet".
- **GroupMe prompts**: `Notifier` strategy (`server/notifications/notifier.ts`);
  `GroupMeNotifier` posts to `https://api.groupme.com/v3/bots/post` with
  `GROUPME_BOT_ID`, no-ops with a logged warning when unset.
  `RsvpPromptService` builds prompts with `APP_URL/schedule/<id>`; manager button
  sends on demand; automatic job prompts scheduled games starting within
  `RSVP_PROMPT_DAYS` (default 4) once and sets `rsvpPromptSentAt` only after a
  successful send.
- **Scheduled jobs**: `instrumentation.ts` starts an unref'd timer in the Node
  runtime (`server/jobs/scheduler.ts`), running at startup and every
  `SYNC_INTERVAL_MINUTES` (default 30): calendar sync when `LEAGUE_ICS_URL` is set
  (or a warning if `TEAM_NAME` missing), then due RSVP prompts. Guarded against
  duplicate start per process; in-process, so single-container only.
- **Time display**: `formatGameDateTime` formats in `America/Chicago` (team
  timezone) — date inputs from managers are converted via browser local time to
  UTC ISO before storage.

## Planned game-day flow (milestones 4–5)

```mermaid
sequenceDiagram
    participant J as Scheduled jobs (idempotent)
    participant G as GroupMe bot
    participant P as Players
    participant M as Manager (phone)
    participant S as Services
    participant L as Live viewers (SSE)

    J->>S: syncSchedule() / sendRsvpPrompts()
    S->>G: "Game Sat 6pm — RSVP: <link>"
    P->>S: one-tap RSVP
    M->>S: record at-bat / play
    S-->>L: game event (SSE)
    M->>S: finalizeGame()
    S->>S: suggest MVP from stats
    M->>S: confirm MVP
    S->>G: post-game summary + stats + MVP
```

## Patterns in use / planned

| Pattern | Where | Why |
| --- | --- | --- |
| Layered / MVC | routes → services → repositories | testable business logic, thin controllers |
| Repository | `server/repositories/` | services stay DB-agnostic |
| Dependency injection (ctor) | services take interfaces | fakes in unit tests |
| Strategy + Factory (planned) | `Notifier`: GroupMe vs web push | second channel already required |
| Pipe and filter (planned) | ICS fetch → parse → upsert | idempotent schedule sync |
| Observer (planned) | game events → SSE + summary | one event, multiple consumers |

Do not introduce a pattern before there is real duplication or a second
implementation; record significant choices as ADRs in `docs/adr/`.
