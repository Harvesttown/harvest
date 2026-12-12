# Harvesttown

A green coffee marketplace. Specialty roasters in Australia browse lots of green
coffee from farms, follow each lot from origin to a local warehouse, and
reserve bags. Harvesttown's team runs the catalogue, containers, contracts and
deliveries from an admin site.

- **Roasters** (Expo app: iPhone, Android, web): browse the catalogue, hold
  bags, request samples, follow their contracts in _My coffee_, ask for a price
  fix and request bags to be released from the warehouse.
- **Admins** (Next.js site): manage farms, containers and lots, invite
  roasters, confirm holds into contracts, fix prices, dispatch releases and send
  samples.

## Architecture

```mermaid
flowchart LR
  subgraph Clients
    R["Roaster app<br/>Expo · iOS / Android / web"]
    A["Admin site<br/>Next.js 16 · server components + actions"]
  end

  subgraph Supabase
    AUTH["Auth<br/>email + password, invites"]
    API["Data API<br/>(PostgREST)"]
    DB[("Postgres<br/>tables, views, RLS,<br/>locking functions")]
    CRON["pg_cron<br/>expire_holds every minute"]
  end

  R -- "publishable key + user session" --> AUTH
  R -- "select views, call functions" --> API
  A -- "user session (server side)" --> API
  A -- "secret key: invites only" --> AUTH
  API --> DB
  CRON --> DB
```

Design choices:

- **The database is the source of truth.** Stock, holds, contracts and
  releases are changed only by `security definer` Postgres functions that lock
  rows in a fixed order (lot, then reservation; contract, then release) and
  raise custom error codes (`HT001`–`HT017`). The apps never count stock or
  totals themselves: they read views such as `lot_catalogue`, `my_contracts`
  and `my_coffee_totals`.
- **Row Level Security everywhere.** `is_admin()` and `current_roaster_id()`
  identify the caller. Roasters see only published lots and their own
  business's rows; admins see everything; logged-out users see nothing.
- **No API server yet.** Both apps talk to Supabase directly. `apps/api` is
  reserved for later.
- **Shared TypeScript packages** (no build step): generated database types,
  Zod form rules used by both apps, and one theme.

### Monorepo

```mermaid
flowchart TB
  roaster["apps/roaster<br/>Expo"] --> db & validation & ui & types
  admin["apps/admin<br/>Next.js"] --> db & validation & ui & types
  db["packages/db<br/>Supabase client + generated types"]
  validation["packages/validation<br/>Zod schemas"]
  ui["packages/ui<br/>colours, fonts, spacing"]
  types["packages/types<br/>domain types"]
  supa["supabase/<br/>migrations, seed.sql, config"] -. "pnpm db:types" .-> db
```

pnpm workspaces + Turborepo. Packages are named `@harvesttown/<folder>`.

### Data model

```mermaid
erDiagram
  warehouses ||--o{ shipments : "destination of"
  farms ||--o{ lots : grows
  shipments |o--o{ lots : carries
  roasters ||--o{ roaster_members : "has logins"
  lots ||--o{ reservations : "held as"
  roasters ||--o{ reservations : makes
  reservations ||--o| contracts : "confirmed into"
  contracts ||--o{ releases : "delivered by"
  contracts ||--o{ price_fix_requests : "price fixed by"
  lots ||--o{ sample_requests : "sampled by"
  roasters ||--o{ sample_requests : asks
```

A lot's stage comes from its shipment (container): _filling_ → at origin,
_on the water_ → on the water, _arrived_ → in store. Read it from the
`lots_with_stage` view. `admins` and `roaster_members` link Supabase Auth users
to a role.

### From hold to delivery

```mermaid
sequenceDiagram
  actor Roaster
  participant App as Roaster app
  participant DB as Postgres
  actor Admin

  Roaster->>App: Hold 20 bags (fixed or C + differential)
  App->>DB: reserve_bags()
  Note over DB: locks the lot row, checks free bags<br/>and the minimum order, takes bags off
  DB-->>App: hold, expires after the roaster's hold hours
  alt Admin confirms in time
    Admin->>DB: confirm_reservation() → contract
  else Time runs out or roaster cancels
    DB->>DB: expire_holds() / cancel_reservation() puts the bags back
  end
  opt C + differential contract
    Roaster->>DB: request_price_fix()
    Admin->>DB: fix_contract_price() sets A$/kg
  end
  Note over Roaster,DB: once the container has arrived (lot in store)
  Roaster->>DB: request_release() (bags, pickup or delivery, day)
  Admin->>DB: dispatch_release()
  Note over DB: contract completes when every bag is dispatched
```

## Repository layout

| Folder                | What it is                                              |
| --------------------- | ------------------------------------------------------- |
| `apps/roaster`        | Expo app (iOS, Android, web) for roasters               |
| `apps/admin`          | Next.js admin site                                      |
| `apps/api`            | Reserved for a future API; empty                        |
| `packages/db`         | Supabase client, generated types, database tests        |
| `packages/validation` | Zod schemas shared by both apps                         |
| `packages/ui`         | Shared theme                                            |
| `packages/types`      | Shared domain types                                     |
| `supabase/`           | `config.jsonc`, migrations, `seed.sql`, email templates |
| `scripts/`            | Staging helpers                                         |
| `docs/`               | Plans, mockups, release notes, staging guide            |

## Running locally

Needs Node.js 20+, pnpm 9 and Docker Desktop (open). Full guide, including
the iPhone Simulator, test logins and troubleshooting: [GUIDELINES.md](GUIDELINES.md).

```bash
pnpm install
pnpm supabase start                                   # local Supabase (first run downloads images)
pnpm db:reset                                         # migrations + seed data
cp apps/admin/.env.example apps/admin/.env.local
cp apps/roaster/.env.example apps/roaster/.env.local
```

Then one terminal tab per app (the Expo menu needs its own tab for key presses):

```bash
pnpm --filter @harvesttown/admin dev     # tab 1: admin site on http://localhost:3000
pnpm --filter @harvesttown/roaster dev   # tab 2: roaster app; press w for web, i for the iPhone Simulator
```

- Roaster app on a phone: scan the QR code with Expo Go (see GUIDELINES for
  the Wi-Fi address it needs).
- Test logins (local only, password `password123`) are listed at the bottom of
  `supabase/seed.sql`.
- Supabase Studio: <http://127.0.0.1:54323>

Everyday commands:

| Command                        | What it does                                      |
| ------------------------------ | ------------------------------------------------- |
| `pnpm test`                    | All tests (database tests need local Supabase)    |
| `pnpm lint` / `pnpm typecheck` | Run both before calling a change done             |
| `pnpm format`                  | Prettier                                          |
| `pnpm build`                   | Production build of the admin site                |
| `pnpm db:reset`                | Rebuild the local database from migrations + seed |
| `pnpm db:types`                | Regenerate `packages/db/src/database.types.ts`    |

Changing the database: add a new file in `supabase/migrations/` (never edit an
applied one), then `pnpm db:reset` and `pnpm db:types`.

## Staging

A hosted copy for the team and pilot roasters, on free tiers. Step-by-step
checklist: [docs/staging.md](docs/staging.md).

```mermaid
flowchart LR
  dev["Your Mac"] -- "pnpm staging:migrate<br/>pnpm staging:data" --> SB[("Supabase<br/>staging project")]
  dev -- "npx vercel --prod" --> V["Vercel<br/>admin site"]
  dev -- "pnpm deploy:roaster --prod" --> E["EAS Hosting<br/>roaster web app"]
  V --> SB
  E --> SB
  phone["Phones and browsers"] --> E
```

| Command                        | What it does                                                     |
| ------------------------------ | ---------------------------------------------------------------- |
| `pnpm staging:link`            | Link the CLI to the staging Supabase project (once)              |
| `pnpm staging:check`           | Dry run: list migrations staging doesn't have yet                |
| `pnpm staging:migrate`         | Apply them                                                       |
| `pnpm staging:data`            | Load the starting catalogue (farms, containers, lots; no logins) |
| `pnpm deploy:roaster [--prod]` | Build the roaster web app against staging and deploy it          |
| `npx vercel@latest --prod`     | Deploy the admin site                                            |

Never load `seed.sql` into staging, and never run `supabase config push` or
`db push --include-seed` against it. Staging secrets live only in the hosts'
settings (Vercel environment variables, `apps/roaster/.env.staging`, which is
git-ignored).

## More

- [GUIDELINES.md](GUIDELINES.md): setup, running and testing in detail
- [PROGRESS.md](PROGRESS.md): what's done, decisions and open questions
- [docs/staging.md](docs/staging.md): staging setup and updates
- [docs/release-notes.md](docs/release-notes.md): what's new for the team and pilot roasters
- [CLAUDE.md](CLAUDE.md): rules for AI-assisted changes
