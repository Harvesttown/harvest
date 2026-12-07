# Progress

Plan: [docs/first-week.md](docs/first-week.md)

## Day 1: foundation

- [x] Monorepo: pnpm workspace, Turborepo, shared tsconfig, ESLint, Prettier
- [x] Scaffold `apps/roaster` (Expo with web) and `apps/admin` (Next.js)
- [x] Scaffold `packages/types`, `packages/validation`, `packages/db`, `packages/ui`
- [x] `supabase init` (CLI v3, `config.jsonc`)
- [x] Confirm `pnpm supabase start` works (Docker Desktop)
- [x] `CLAUDE.md`
- [x] Put mockups and logo in `docs/`
- [x] Commit "Initial monorepo"

## Day 2: database

- [x] Migrations: `farms`, `lots`, `shipments`, `roasters`, `reservations`, `contracts`, `warehouses`
- [x] Hold length: default 48h (`app_settings`) plus a per-roaster override (`hold_hours_for()`)
- [x] Constraint: free bags never below zero (and never above total)
- [x] `seed.sql` with realistic test farms, lots and two roasters
- [x] Generate TypeScript types into `packages/db` (`pnpm db:types`)

## Day 3: reserving safely

- [x] `reserve_bags` database function (locks the lot, checks stock in one transaction)
- [x] `cancel_reservation` and `confirm_reservation` (hold → contract with the price locked at hold time)
- [x] Hold expiry: `expire_holds()` run every minute by pg_cron
- [x] Test: two roasters reserving the last bags at once, only one succeeds (`pnpm test`, 16 tests)
- [x] Day 4: decide who may call each function

## Day 4: access rules and login

- [x] Supabase auth: email + password, self sign-up off (roasters are invited), passwords 10+ chars with letters and digits
- [x] `admins` and `roaster_members` (several logins per business, several admins)
- [x] Row level security on every table
- [x] Reservation functions check who is calling (roasters: own business; confirm: admins only)
- [x] Lots: `free_bags` can't be set by hand; changing `total_bags` moves it by the same amount
- [x] Tests: a roaster can't read or change another roaster's data (`pnpm test`, 35 tests)
- [ ] Day 5: admin site "invite roaster" (invite by email, then add a `roaster_members` row)

## Day 5: admin website

- [ ] Add and edit lots
- [ ] Move a shipment to the next stage
- [ ] List reservations, confirm or cancel

## Week 2

- [ ] Roaster app: add Expo Router
- [ ] Roaster app: login, lots catalogue, lot page with reserve, My coffee
- [ ] Container tracker
- [ ] Photos and documents
- [ ] Notifications
- [ ] Xero
- [ ] Not modelled yet (seen in mockups): bag releases from store, sample requests, documents

## Questions to settle before Day 2

- [x] Warehouse city: **Adelaide** for now. More cities (possibly in other countries) later, so warehouses are a table (name, city, country), not a hard-coded value. The mockups' "Melbourne warehouse" is a placeholder.
- [x] Hold length: **48 hours** by default, configurable per roaster (nullable override on `roasters`, falling back to the default).
- [x] Roasters are **invited** by an admin (no self sign-up). Login is email + password. A business can have several logins; there can be several admins.
- [ ] Is pricing per kg in AUD for fixed contracts? Who carries exchange-rate risk?

## Decisions parked

- [ ] Supabase experimental local stack (`SUPABASE_EXPERIMENTAL_STACK=1 supabase init --force`): not switching for now. It rewrites `supabase/config.jsonc`, so decide before editing that file.
