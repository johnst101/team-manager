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

## Planned game-day flow (milestones 2–5)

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
