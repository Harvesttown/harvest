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
- [ ] Day 4: decide who may call each function (functions are blocked from the API until then)

## Day 4: access rules and login

- [ ] Supabase auth for roasters and the admin
- [ ] Row level security on every table
- [ ] Tests: a roaster can't read another roaster's data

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
- [ ] Are roasters invited, or can they sign up themselves?
- [ ] Is pricing per kg in AUD for fixed contracts? Who carries exchange-rate risk?

## Decisions parked

- [ ] Supabase experimental local stack (`SUPABASE_EXPERIMENTAL_STACK=1 supabase init --force`): not switching for now. It rewrites `supabase/config.jsonc`, so decide before editing that file.
