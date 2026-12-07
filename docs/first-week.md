# Harvest: first week plan

Give Claude Code one task at a time. Start each in plan mode, review, then commit.

## Day 1: foundation

- Create the monorepo: pnpm workspace, Turborepo, shared tsconfig, ESLint, Prettier
- Scaffold `apps/roaster` (Expo with web), `apps/admin` (Next.js), `packages/types`, `packages/validation`, `packages/ui`
- `supabase init`, confirm `supabase start` works
- Add `CLAUDE.md`, put mockups and logo in `docs/`
- Commit: "Initial monorepo"

## Day 2: database

- Migrations: `farms`, `lots`, `shipments`, `roasters`, `reservations`, `contracts`
- Constraint: free bags never below zero
- `seed.sql` with realistic test farms, lots and two roasters
- Generate TypeScript types into `packages/db`

## Day 3: reserving safely

- A `reserve_bags` database function that locks the lot and checks stock in one transaction
- Hold expiry (scheduled job that releases expired holds)
- Tests: two roasters reserving the last bags at the same time, only one succeeds

## Day 4: access rules and login

- Supabase auth for roasters and for the admin
- Row level security on every table, with tests that a roaster can't read another roaster's data

## Day 5: admin website

- Add and edit lots, move a shipment to the next stage
- List reservations, confirm or cancel

## Week 2

- Roaster app: login, lots catalogue, lot page with reserve, My coffee
- Then: container tracker, photos and documents, notifications, Xero

## Questions to settle before Day 2

- Which Australian warehouse city, and the real hold length?
- Are roasters invited by you, or can they sign up themselves?
- Is pricing per kg in AUD for fixed contracts? Who carries exchange-rate risk?
