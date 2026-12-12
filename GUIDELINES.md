# Harvesttown: running and testing the project

How to set up, run and test each part of the project on a Mac.

## What's in the repo

| Part                     | Folder                 | What it is                                         | Status          |
| ------------------------ | ---------------------- | -------------------------------------------------- | --------------- |
| Database                 | `supabase/`            | Postgres schema, reservation functions, seed data  | Working, tested |
| Database types and tests | `packages/db/`         | Generated TypeScript types, database tests         | Working, tested |
| Roaster app              | `apps/roaster/`        | Expo app for iPhone, Android and web               | Login and tabs  |
| Admin site               | `apps/admin/`          | Next.js website for managing lots and reservations | Working         |
| API                      | `apps/api/`            | Reserved for later                                 | Empty           |
| Shared form rules        | `packages/validation/` | Zod rules for every form, with tests               | Working, tested |
| Shared theme             | `packages/ui/`         | Colours, Inter font, spacing, with tests           | Working, tested |
| Shared types             | `packages/types/`      | Shared domain types                                | Empty           |

The admin site is connected to the database. The roaster app has login, logout, the lots catalogue, the lot page with reserving, cancelling and sample requests, My coffee (totals, contracts, fix price, release bags) and a theme switcher.

## 1. One-time setup

### Install these first

| Tool                | Why                             | How to check                                                     |
| ------------------- | ------------------------------- | ---------------------------------------------------------------- |
| Node.js 20 or newer | Runs everything                 | `node -v`                                                        |
| pnpm 9              | Installs packages, runs scripts | `pnpm -v` (install with `brew install pnpm`)                     |
| Docker Desktop      | Runs the local database         | Whale icon in the menu bar; `docker info` shows a server version |
| Xcode (optional)    | Only for the iPhone Simulator   | See [iPhone Simulator](#iphone-simulator) below                  |

Docker Desktop must be **open** for anything database-related to work. Installing the `docker` command alone (`brew install docker`) isn't enough.

### Get the project running

```bash
cd ~/Development/harvest
pnpm install              # installs every app and package
pnpm supabase start       # first run downloads several GB of images
pnpm test                 # database, form-rule, theme and roaster-app tests should all pass
cp apps/admin/.env.example apps/admin/.env.local     # admin site settings
cp apps/roaster/.env.example apps/roaster/.env.local # roaster app settings
```

All commands in this guide run from the repo root (`harvest/`) unless stated otherwise.

## 2. Everyday commands

| Command                | What it does                                           |
| ---------------------- | ------------------------------------------------------ |
| `pnpm supabase start`  | Start the local database (Docker Desktop must be open) |
| `pnpm supabase stop`   | Stop it and free up memory                             |
| `pnpm supabase status` | Show local URLs and keys                               |
| `pnpm test`            | Run all tests                                          |
| `pnpm lint`            | Check code style and common mistakes                   |
| `pnpm typecheck`       | Check TypeScript types everywhere                      |
| `pnpm format`          | Auto-format all files with Prettier                    |
| `pnpm build`           | Production build of the admin site                     |

Before you call a change done, run:

```bash
pnpm lint && pnpm typecheck && pnpm test
```

## 3. Running each part

### Database (Supabase)

```bash
pnpm supabase start
```

| Service                                | Address                                                   |
| -------------------------------------- | --------------------------------------------------------- |
| Studio (web UI for browsing tables)    | http://127.0.0.1:54323                                    |
| API                                    | http://127.0.0.1:54321                                    |
| Postgres                               | `postgresql://postgres:postgres@127.0.0.1:54322/postgres` |
| Mailpit (catches emails the app sends) | http://127.0.0.1:54324                                    |

The database starts with test data from `supabase/seed.sql`: an Adelaide warehouse, 5 Colombian farms, 3 containers, 5 lots and 2 roasters, plus holds and contracts.

#### Test logins (local only)

Every test login uses the password `password123`:

| Email                     | Who                                                  |
| ------------------------- | ---------------------------------------------------- |
| `admin@harvesttown.test`  | Admin: sees and manages everything                   |
| `sam@littlegull.test`     | Little Gull Roasters                                 |
| `jo@littlegull.test`      | Little Gull Roasters (second person, same business)  |
| `alex@stonefruit.test`    | Stonefruit Coffee Co                                 |
| `nobody@harvesttown.test` | Logged in but not linked to a business: sees nothing |

Self sign-up is switched off, so new people can only join by invitation. Emails the local Supabase sends, such as invites and password resets, land in Mailpit (http://127.0.0.1:54324) instead of a real inbox.

After changing `supabase/config.jsonc`, restart Supabase (`pnpm supabase stop`, then `pnpm supabase start`). It only reads the file when it starts.

To wipe the local database and rebuild it from scratch (migrations, then seed data):

```bash
pnpm db:reset
```

Do this whenever the data gets messy from manual testing, or after pulling someone else's database changes.

### Admin site (Next.js)

The first time, copy the settings file (it holds the local Supabase address and keys, which are the same on every machine):

```bash
cp apps/admin/.env.example apps/admin/.env.local
```

Then, with Supabase running:

```bash
pnpm --filter @harvesttown/admin dev
```

Open http://localhost:3000 and log in as `admin@harvesttown.test` / `password123`. Pages reload as you save.

| Page       | What you can do                                                                       |
| ---------- | ------------------------------------------------------------------------------------- |
| Holds      | Confirm a hold (creates a contract) or cancel it (bags go back on sale)               |
| Requests   | Set the A$/kg on C + differential contracts, dispatch bag releases, mark samples sent |
| Lots       | Add and edit lots, publish them for roasters                                          |
| Containers | Add containers, mark them as on the water, then arrived                               |
| Roasters   | Add and edit roasters, set hold lengths, invite people to log in                      |
| Farms      | Add farms and cooperatives                                                            |

Only admins can use the site. Roaster logins are turned away with a message. The header shows how many holds and requests are waiting.

#### Trying a whole order locally

1. In the roaster app, log in as `sam@littlegull.test`, open a lot and reserve some bags.
2. In the admin site, open **Holds** and confirm it. It appears in Sam's **My coffee** as a contract.
3. In the app, on the Tolima contract (in store), tap **Release bags** and send a request.
4. In the admin site, open **Requests** and mark it dispatched. Sam's delivered total goes up.
5. Log in to the app as `alex@stonefruit.test`: the C + differential reminder asks to fix the Cauca price. Set the price under **Requests** and the reminder disappears.

#### Trying an invite locally

1. On a roaster's page, invite any email address, e.g. `kim@beanthere.test`.
2. Open Mailpit (http://127.0.0.1:54324) and click the link in the invite email.
3. Choose a password. The new login is linked to that roaster.

Invite links only work once.

### Roaster app (Expo)

```bash
pnpm --filter @harvesttown/roaster web     # in the browser
pnpm --filter @harvesttown/roaster ios     # iPhone Simulator (needs Xcode)
pnpm --filter @harvesttown/roaster dev     # menu: pick web, iOS or Android, or scan the QR code
```

- **In a browser:** opens at http://localhost:8081.
- **On your own phone:** install **Expo Go** from the App Store or Google Play, run the `dev` command, and scan the QR code. Your phone and Mac must be on the same Wi-Fi network.
- **Logging in:** use a roaster test login, such as `sam@littlegull.test` / `password123`. Admin logins are refused in the app, because admins use the admin site.
- **Phone can't reach the database:** on a phone, `127.0.0.1` means the phone itself. In `apps/roaster/.env.local`, set `EXPO_PUBLIC_SUPABASE_URL` to your Mac's address (find it with `ipconfig getifaddr en0`), for example `http://192.168.1.20:54321`, then restart the `dev` command.
- **Theme:** the person button (top right) opens Account, where you can switch between Harvest (the mockups' warm dark grey) and Midnight (dark blue). The choice is remembered on that device.

#### iPhone Simulator

Needs Xcode from the App Store, plus this one-time setup in Terminal:

```bash
sudo xcode-select -s /Applications/Xcode.app/Contents/Developer
sudo xcodebuild -license accept
xcodebuild -runFirstLaunch
xcodebuild -downloadPlatform iOS     # downloads the simulator, several GB
```

### Running the apps side by side

Open one Terminal tab per app rather than using `pnpm dev`. The Expo menu needs its own tab to accept key presses.

```bash
# Tab 1
pnpm supabase start
pnpm --filter @harvesttown/admin dev

# Tab 2
pnpm --filter @harvesttown/roaster web
```

## 4. Tests

There are two sets of tests:

- **Database tests** in `packages/db/tests/` run against the **local database**, so Docker Desktop and Supabase must be running.
- **Form-rule tests** in `packages/validation/tests/` check the rules every form uses, with no database needed.
- **Theme tests** in `packages/ui/tests/` check that every text colour is readable on its background (WCAG 4.5:1) in both themes.
- **Roaster app tests** in `apps/roaster/src/` run the app's screens with a pretend Supabase, so no database is needed.

```bash
pnpm test                                                    # everything
pnpm --filter @harvesttown/db test -- --reporter=verbose     # list each test by name
pnpm --filter @harvesttown/db test -- -t "last bags"         # only tests whose name matches
cd packages/db && pnpm vitest                                # re-run on every save
```

### What's covered

- **Reserving:** bags come off free stock, holds expire after 48 hours (or the roaster's own hold length), and the price is locked when the hold is made.
- **Two roasters at once:** when two roasters reserve the last bags at the same moment, exactly one succeeds. A burst of 12 requests for 5 bags never oversells.
- **Cancel, confirm and expiry:** bags go back to free stock correctly, and a contract keeps the locked price.
- **Bad requests:** zero bags, unpublished lots, unknown roasters and prices that don't exist are all refused with a clear error code.
- **Logged-out visitors:** see nothing and can't call any reservation function.
- **Roasters:** see only published lots and their own business's holds and contracts, and share them with colleagues at the same business. They can reserve and cancel for their own business only, and can't confirm holds or write any table directly.
- **Admins:** see everything, reserve on a roaster's behalf, and confirm holds into contracts. They can't set free bags by hand. Changing a lot's total moves free bags by the same amount, and can't go below what's already held.
- **Containers:** move filling → on the water → arrived, never backwards or with dates out of order, and only admins can move them. A container's lots can't add up to more bags than it holds.
- **Roaster app login:** signed-out people are sent to the login screen from every tab and can't reach the tabs. Wrong passwords and admin logins are refused. A roaster lands on Lots after logging in, a saved session skips the login screen, and logging out returns to login. Long sessions are split into pieces small enough for the iPhone Keychain.
- **Lots catalogue:** the database view shows roasters published lots only, with the right bags free and reserved, and can't be written to. In the app, each card's text matches the mockup, search ignores case and accents, the filter counts match the lots shown, sold-out lots come last, and the loading, empty, no-match and error screens appear when they should.
- **Minimum order and samples:** a lot's minimum order is enforced by the database, and the last bags under the minimum must go together. Sample requests go only through `request_sample`, one open request per business per lot, and only admins can mark them sent.
- **Lot page:** the journey, prices and bag limits match the lot; reserving shows the hold with its end time; when someone else takes the bags first the page explains it and refreshes the stock; cancelling and sample requests work; the business's own hold length is shown. The app tests use a pretend Supabase (`apps/roaster/src/test/fake-supabase.ts`), so they need no database.
- **My coffee:** the totals match the underlying holds, contracts and releases for every business, and follow a hold, a release and its dispatch. Price fixes are asked for once, by the contract's business, and set by admins only. Releases never take more bags than the contract has left, need the coffee in store and a fixed price, can be cancelled while waiting, are dispatched by admins only, and complete the contract when every bag has gone. In the app, the tiles, cards, fix reminder and the fix and release screens behave as above.
- **Form rules:** every admin form's checks (required fields, numbers, dates, ABN, email, passwords) give the right message for the right field.

The database tests expect the seed data as it was loaded. If they fail after you've clicked around the admin site, run `pnpm db:reset` first. Each test creates its own temporary lots and deletes them afterwards. The access tests act as the test logins above, the same way requests from the apps arrive through the Supabase API.

### Testing against a different database

The tests use the local database by default. To point them somewhere else:

```bash
SUPABASE_DB_URL="postgresql://…" pnpm test
```

Never point the tests at the live production database: they write and delete data.

## Staging

The hosted copy for the team and pilot roasters (Supabase, Vercel, EAS Hosting, all free tiers): setup and updates are in [docs/staging.md](docs/staging.md). Never load `seed.sql` there.

```bash
pnpm staging:check && pnpm staging:migrate   # apply new migrations to staging
pnpm staging:data                            # starting catalogue, once
pnpm deploy:roaster --prod                   # roaster web app
npx vercel@latest --prod                     # admin site
```

## 5. Changing the database

1. Create a new migration file. Never edit one that has already been applied.
   ```bash
   pnpm supabase migration new describe_the_change
   ```
2. Write the SQL in the new file under `supabase/migrations/`.
3. Rebuild the local database and regenerate the TypeScript types:
   ```bash
   pnpm db:reset
   pnpm db:types
   ```
4. Run `pnpm lint && pnpm typecheck && pnpm test`.

Never edit `packages/db/src/database.types.ts` by hand. `pnpm db:types` writes it.

## 6. Troubleshooting

| Problem                                                                      | Fix                                                                                   |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `failed to connect to the docker API` / `docker.sock: no such file`          | Docker Desktop isn't open. Open it and wait for the whale icon to stop animating.     |
| `ECONNREFUSED 127.0.0.1:54322` when testing                                  | Supabase isn't running. Run `pnpm supabase start`.                                    |
| `function reserve_bags does not exist`, or other missing tables or functions | Your local database is out of date. Run `pnpm db:reset`.                              |
| Tests fail after you edited data in Studio                                   | Run `pnpm db:reset` to restore the seed data.                                         |
| `xcodebuild requires Xcode … command line tools instance`                    | Run the [iPhone Simulator](#iphone-simulator) setup.                                  |
| `Port 3000 (or 8081) is already in use`                                      | Another copy is still running. Close the other Terminal tab, or press `Ctrl+C` there. |
| ESLint errors mentioning `getFilename is not a function`                     | ESLint was upgraded to v10. The project must stay on v9.                              |
| A change to `supabase/config.jsonc` has no effect                            | Restart Supabase: `pnpm supabase stop`, then `pnpm supabase start`.                   |
| Admin site says `Missing NEXT_PUBLIC_SUPABASE_URL`                           | Copy `apps/admin/.env.example` to `apps/admin/.env.local`.                            |
| Invite emails don't arrive                                                   | They go to Mailpit (http://127.0.0.1:54324), not a real inbox.                        |
| Anything else odd after pulling changes                                      | Run `pnpm install`, then `pnpm db:reset`.                                             |
