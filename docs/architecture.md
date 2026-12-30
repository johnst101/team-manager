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
    participant B as Browser (AddPlayerForm)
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

## Auth

- Passwords hashed with bcrypt (`server/auth/passwordHasher.ts`); no Auth.js/NextAuth dependency.
- Stateless HS256 JWT in httpOnly cookie `tm_session`, signed with `AUTH_SECRET`
  (`server/auth/sessionToken.ts` + `session.ts`). Max age 7 days.
- Login: `POST /api/auth/login` → `AuthService` (players repo + hasher) → sets cookie.
  Logout: `POST /api/auth/logout`. Unknown/wrong/inactive all return the same 401.
- Authorization: pure helpers in `server/auth/access.ts`. Every protected route
  handler/page calls `getSession()` and checks role server-side (401/403 or redirect
  `/login`). UI hiding is cosmetic only.
- First manager is created by `pnpm db:seed` from `MANAGER_EMAIL` / `MANAGER_PASSWORD`
  (idempotent upsert). Adding password login for players is future work.

## Auth flow

```mermaid
sequenceDiagram
    participant B as Browser (/login)
    participant A as POST /api/auth/login
    participant S as AuthService
    participant R as PlayerRepository
    participant H as BcryptPasswordHasher

    B->>A: { email, password }
    A->>S: login(email, password)
    S->>R: findAuthByEmail(normalized)
    R-->>S: auth record (incl. passwordHash)
    S->>H: verify(password, hash)
    H-->>S: true/false
    S-->>A: SessionUser or null
    A-->>B: 401 generic error OR Set-Cookie tm_session (signed JWT) + user
```

Every protected handler/page calls `getSession()` (verifies the JWT) and checks
role via `server/auth/access.ts`. Unauthenticated → 401 / redirect `/login`;
wrong role → 403. See `docs/adr/0002-auth.md`.

## Planned game-day flow (milestones 3–5)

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
