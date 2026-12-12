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
- [x] Day 5: admin site "invite roaster" (invite by email, then add a `roaster_members` row)

## Day 5: admin website

- [x] Admin login (admins only; roasters are turned away) and log out
- [x] Holds: list waiting holds, confirm or cancel; recent activity
- [x] Lots: list, add, edit (free bags managed by the database)
- [x] Containers: list, add, move to the next stage (`advance_shipment`: filling → on the water → arrived, never backwards)
- [x] Container capacity enforced in the database (lots can't exceed it)
- [x] Roasters: list, add, edit, per-roaster hold length, default hold length
- [x] Invite people to a roaster: email invite → set password page (`/auth/confirm`, `/set-password`)
- [x] Farms: list and add
- [x] Shared form rules in `packages/validation` (Zod), with tests
- [x] Checked end to end in Chrome (21 steps, one-off script; not in the repo)
- [ ] Later: remove a person from a roaster, edit farms and containers, delete lots
- [ ] Before going live: set sign-up off, site URL and the invite email template in the hosted Supabase project

## Week 2

Plan: `docs/week-2.md`. Design: `docs/Coffee Import App Mockups-png/`.

- [x] Day 1: app shell, theme and login
  - Expo Router with Lots, My coffee and Documents tabs, plus an Account screen
  - Theme in `packages/ui`: Inter only (no Fraunces). Two themes: **Harvest** (mockup colours, the default) and **Midnight** (dark blue), switched in Account
  - Supabase session kept in the Keychain/Keystore (browser storage on web); login, logout
  - Signed-out people are sent to login; only roaster logins get in (admins are refused)
  - Tests: 17 app tests (routing guard, login errors, session storage) and 31 theme contrast tests
- [x] Day 2: lots catalogue
  - `lot_catalogue` view: published lots with farm, stage, export month and reserved bags, so the app doesn't join or count
  - Lot cards as in the mockup; farm name on the second line; "Ships Jan 2027" from the container's export month; sold-out lots greyed at the bottom
  - Search (region, variety, process, farm; ignores accents), stage chips with live counts, pull to refresh, reloads when you come back to the tab
  - Loading, empty, no-match and error (with retry) states
  - Tests: 2 database tests for the view, 15 app tests for card text, search, filters and the screen
- [x] Day 3: lot page and reserving
  - Lot page: title, farm, SCA, tasting notes, farm photo slot (photos come in week 3), five-stage journey with dates, fixed price or C + differential switch
  - Bag counter (buttons or typed) kept between the lot's minimum order and the bags left; new `lots.min_bags` (set on the admin lot form); when fewer than the minimum are left, they go together
  - Reserve calls `reserve_bags`; the hold shows its end time and a live countdown; cancel with a confirm step
  - "Someone just took these bags": clear message, stock refreshed, counter lowered; sold out when none are left
  - Request sample with an optional note (`sample_requests` table, `request_sample()` function, one open request per business per lot)
  - "Held for N hours" uses the business's own hold length
  - Tests: 11 database tests (minimum order, sample requests, access), 22 app tests (lot page screen, journey, limits, prices, errors, countdown); the race for the last bags is covered by the existing database tests
- [x] Day 4: My coffee
  - Totals tiles (on hold, in transit, in store, delivered) from the `my_coffee_totals` view; contract list from `my_contracts`
  - Hold and contract cards with stage tag, delivered bar and status line ("60 delivered · 30 left · 10 on the way", "ETA 8 Jan 2027", "Ships Jan 2027")
  - C + differential reminder with Fix: the roaster asks (`request_price_fix`), an admin enters the A$/kg (`fix_contract_price`)
  - Release bags: number of bags, pickup or delivery, preferred weekday, note (`request_release`); bags come off "left" straight away; an admin dispatches (`dispatch_release`) and they count as delivered; the contract completes when every bag has gone
  - Release blocked until the coffee is in store and the price is fixed (checked in the database)
  - Seed: releases for Little Gull (60 delivered, 10 asked for) and Stonefruit (20 delivered)
  - Tests: 12 database tests (totals match the underlying rows, fixes, releases, access), 17 app tests
  - Not in the app yet: roasters cancelling a release they asked for (the database function exists)
- [x] Day 5: admin links, polish and release (staging deploy moved to later, by decision)
  - Admin **Requests** page: set A$/kg on C + differential contracts, dispatch or cancel releases, mark samples sent or cancel; header shows holds and requests waiting. Confirming holds into contracts was already on **Holds**
  - Fixed: every admin page logged a Next.js "Date.now() while prerendering" error (server client now awaits `io()`)
  - Consistency: "In AU store" wording in both admin and app; test data uses the seed business names; seed has an example fix request and sample request so every screen has data
  - Accessibility: every control has a screen-reader label (checked); contrast tests cover the new colour pairs (37 tests); large text: totals go two per row, lot page buttons stack, button labels wrap, journey rows wrap
  - Form fix: an empty required date now says "… is required"
  - `docs/release-notes.md`
- [ ] Not modelled yet (seen in mockups): bag releases from store, sample requests, documents

## Settled for week 2 day 3

- [x] Hold reminder: in-app countdown now; push/email reminder with notifications (week 4)
- [x] Roasters can cancel a hold while it's held (until Harvesttown confirms it); to change the bag count, cancel and reserve again
- [x] Minimum order: set per lot; the last bags can always go together even if under the minimum
- [x] Sample request: one tap plus an optional note; admins see them on day 5

## Questions to settle before Day 2

- [x] Warehouse city: **Adelaide** for now. More cities (possibly in other countries) later, so warehouses are a table (name, city, country), not a hard-coded value. The mockups' "Melbourne warehouse" is a placeholder.
- [x] Hold length: **48 hours** by default, configurable per roaster (nullable override on `roasters`, falling back to the default).
- [x] Roasters are **invited** by an admin (no self sign-up). Login is email + password. A business can have several logins; there can be several admins.
- [ ] Is pricing per kg in AUD for fixed contracts? Who carries exchange-rate risk?

## Settled for week 2 day 4

- [x] Fix price: the roaster asks in the app; an admin works out and enters the A$/kg
- [x] Release bags: roaster asks (bags, pickup or delivery, preferred day, note); bags come off "left" at once; delivered once an admin dispatches
- [x] A C + differential price must be fixed before any bags are released
- [x] Staging: free tiers (Supabase Sydney, Vercel for admin, EAS Hosting for the roaster web app). Scripts and checklist ready in `docs/staging.md`
- [ ] Staging: create the accounts and deploy (steps in `docs/staging.md`), then try it on a real phone
- [ ] **Still open:** who carries the exchange-rate risk on C + differential contracts until the price is fixed

## Decisions parked

- [ ] Supabase experimental local stack (`SUPABASE_EXPERIMENTAL_STACK=1 supabase init --force`): not switching for now. It rewrites `supabase/config.jsonc`, so decide before editing that file.
