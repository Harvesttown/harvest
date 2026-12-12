# Harvesttown

Green coffee marketplace: roasters reserve bags from farm lots. pnpm + Turborepo monorepo.

## Layout

- `apps/roaster` — Expo app (iOS, Android, web). See `apps/roaster/AGENTS.md`.
- `apps/admin` — Next.js admin site (App Router, Tailwind). See `apps/admin/AGENTS.md`.
- `apps/api` — reserved for the API (or Supabase functions); empty for now.
- `packages/types` — shared domain types (Lot, Reservation, Contract…).
- `packages/validation` — shared Zod schemas.
- `packages/db` — Supabase client and generated database types.
- `packages/ui` — shared theme (colours, fonts).
- `supabase/` — `config.jsonc`, SQL migrations, `seed.sql`.
- `docs/` — plans and mockups (`docs/first-week.md`).

Packages are named `@harvesttown/<folder>` and export TypeScript source directly (no build step).

## Commands (run from the repo root)

Project overview, architecture (Mermaid diagrams), local running and staging: `README.md`. Full setup, running and testing guide for humans: `GUIDELINES.md`. Keep it up to date when commands change.

```bash
pnpm install
pnpm dev                 # all dev servers
pnpm lint                # lint everything
pnpm typecheck           # tsc in every workspace
pnpm build               # build the admin site
pnpm format              # prettier
pnpm --filter @harvesttown/roaster dev   # one workspace
pnpm supabase start      # local Supabase (needs Docker Desktop running)
pnpm db:reset            # rebuild local DB from migrations + seed.sql
pnpm db:types            # regenerate packages/db/src/database.types.ts
pnpm test                # database tests (needs local Supabase running)
```

Run `pnpm lint typecheck` before calling a task done.

## Rules

- Keep `README.md` up to date with every request: before finishing, update its description, architecture and Mermaid diagrams, data model, commands, local running and staging sections for anything the change affects (new tables, functions, flows, apps, packages, scripts or hosts).
- Never commit (or push) automatically. Leave changes uncommitted and only run `git commit` when explicitly asked.
- Add Expo dependencies with `npx expo install <pkg>` from `apps/roaster`, never `pnpm add`.
- Keep ESLint on v9: `eslint-plugin-react` (used by both Expo and Next configs) breaks on v10.
- Every database change is a new SQL file in `supabase/migrations/`; never edit an applied migration.
- After any migration: `pnpm db:reset` then `pnpm db:types`. Never edit `database.types.ts` by hand.
- A lot's stage (at origin / on the water / in store) comes from its shipment; read it from the `lots_with_stage` view.
- Stock rules belong in the database (constraints, locking functions), not only in app code.
- Never change `lots.free_bags` directly: only through `reserve_bags`, `cancel_reservation` and `expire_holds`. Lock order is lot row, then reservation row.
- Access: `is_admin()` and `current_roaster_id()` identify the caller. Roasters only see their own business's rows and published lots; admins see everything; logged-out users see nothing. Every new table needs RLS enabled plus policies, and a test in `packages/db/tests/access.test.ts`.
- Reservations and contracts are never written directly by app users: only through the reservation functions (`security definer`, they check the caller).
- Test logins (local only, password `password123`) are listed at the bottom of `supabase/seed.sql`.
- Admin site (`apps/admin`, Next.js 16 with Cache Components): read `apps/admin/AGENTS.md` and the bundled docs first. Every page reads data inside `<Suspense>`; every page data loader and every Server Action starts with `requireAdmin()` (`src/lib/auth.ts`), even though `src/proxy.ts` also checks. Validate forms with `@harvesttown/validation` schemas; show DB errors with `friendlyError()`.
- The admin server Supabase client (`src/lib/supabase/server.ts`) awaits `io()` after `cookies()`: supabase-js reads the clock, which Next.js refuses during (partial) prerendering. Keep it; without it every page logs "unstable value Date.now()".
- The secret-key client (`src/lib/supabase/admin.ts`) is only for what RLS can't do (invites, reading login emails), and only after `requireAdmin()`.
- Reservation errors use custom codes: `HT001`–`HT006` are listed at the top of the `reservation_functions` migration, `HT007`–`HT008` in `admin_operations`, `HT009` (below the lot's minimum order) and `HT010` (sample already requested) in `lot_page_and_samples`, `HT011`–`HT017` (contracts, price fixes, releases) in `my_coffee`. Add new codes in the migration that introduces them and list them here.
- Minimum order: `lots.min_bags`. A reservation must be at least `least(min_bags, free_bags)`, so when fewer bags are left than the minimum, the roaster takes them all.
- Sample requests are created only through `request_sample()` (one open request per business per lot); admins update status.
- Releases and price fix requests are written only through their functions: roasters call `request_release`, `cancel_release` and `request_price_fix`; admins call `fix_contract_price`, `dispatch_release` and `cancel_release`. A contract's bags left (bags minus requested and dispatched releases) is checked while holding the contract row lock; lock order is contract row, then release row.
- A C + differential contract must have its price fixed before any release. My coffee totals come from the `my_coffee_totals` and `my_contracts` views, never counted in the app.
- Supabase CLI is a dev dependency (v3): run it as `pnpm supabase …`.
- Staging (`docs/staging.md`): never load `seed.sql` there (only `supabase/staging-data.sql`), never run `supabase config push` or `db push --include-seed` against it. Auth settings for staging live in the Supabase dashboard. Deploy or migrate staging only when the user asks.
