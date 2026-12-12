# Harvest: week 2 plan

Goal: a roaster can log in, browse lots, reserve bags and see what they've reserved or bought, in the Expo app (iOS, Android and web).

Same way of working as week 1: plan mode first, one task at a time, tests with the code, commit after each piece that works. Design reference: `docs/mockups/` (midnight blue page).

## Before you start (Day 0 checklist)
- [ ] `pnpm typecheck && pnpm test` pass on main
- [ ] `supabase db reset` rebuilds the database with seed data
- [ ] Row level security tests pass (a roaster can't read another roaster's data)
- [ ] The `reserve_bags` function and its concurrency test pass
- [ ] Questions from week 1 answered and written into `CLAUDE.md`: hold length, invite-only or self sign-up, who carries exchange-rate risk

## Day 1: app shell, theme and login
- In `apps/roaster`: Expo Router, bottom tabs for Lots, My coffee and Documents
- Theme in `packages/ui`: colours, Fraunces and Inter fonts, spacing; midnight blue as the default theme with the others as options
- Supabase client with secure session storage, login and logout screens
- Redirect to login when signed out
- Test: signed-out users can't reach the tabs

## Day 2: lots catalogue
- Query lots with their free bags (a database view, so the app doesn't count)
- Lot card: name, farm, altitude, status tag, reserved bar, bags free of total, SCA score, date
- Search and the filters (All, In Colombia, On the water, In AU); show counts that match the real data
- Loading, empty and error states
- Status shown as text plus colour, touch targets 44 px or more

## Day 3: lot page and reserving
- Lot detail: farm photo slot, tasting notes, five-stage journey, price
- Fixed price or C + differential switch
- Bag counter limited to free bags
- Reserve button calls `reserve_bags`; show the hold and when it expires
- Handle "someone just took these bags": show a clear message and refresh stock
- Request sample button saves a request for the admin site
- Test: two reservations racing for the last bags, only one succeeds

## Day 4: My coffee
- Totals: on hold, in transit, in store, delivered (from the database, not hard-coded)
- Contract cards with status and progress
- Reminder when a contract is still on C + differential, with a Fix price action
- Release bags from warehouse stock (reduces the bags left on the contract)
- Test: totals match the underlying reservations and contracts

## Day 5: admin links, polish and release
- Admin website: confirm a reservation so it becomes a contract, and see roasters' sample requests
- Fix inconsistencies found while building: sample data should agree between screens
- Accessibility pass: labels on icon buttons, contrast, text scaling
- Deploy the web version of the roaster app to staging; run on a real phone against staging
- Write a short `docs/release-notes.md`

## Done when
- A roaster can sign in, reserve bags on a lot, and see the hold in My coffee
- The admin can confirm that reservation
- Two roasters can't take the same bags
- It runs on a phone and in a browser against staging

## Not this week
Container tracker, photos and documents (week 3). Notifications, Xero and the coffee C price feed (week 4 or later).

## Questions to settle before Day 3
- What happens when a hold expires: does the roaster get a reminder first?
- Can a roaster edit or cancel a hold, and until when?
- Minimum order: is one bag allowed, or a minimum per lot?
