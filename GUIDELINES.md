# Harvesttown: running and testing the project

How to set up, run and test each part of the project on a Mac.

## What's in the repo

| Part                     | Folder                               | What it is                                         | Status              |
| ------------------------ | ------------------------------------ | -------------------------------------------------- | ------------------- |
| Database                 | `supabase/`                          | Postgres schema, reservation functions, seed data  | Working, tested     |
| Database types and tests | `packages/db/`                       | Generated TypeScript types, database tests         | Working, tested     |
| Roaster app              | `apps/roaster/`                      | Expo app for iPhone, Android and web               | Starter screen only |
| Admin site               | `apps/admin/`                        | Next.js website for managing lots and reservations | Starter page only   |
| API                      | `apps/api/`                          | Reserved for later                                 | Empty               |
| Shared code              | `packages/types`, `validation`, `ui` | Shared types, validation rules, theme              | Empty               |

Login and access rules are in place in the database (Day 4), but the apps don't connect to it yet. That comes with the admin and roaster screens (Day 5 and Week 2).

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
pnpm test                 # should end with "Tests 35 passed"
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

```bash
pnpm --filter @harvesttown/admin dev
```

Open http://localhost:3000. Pages reload as you save.

### Roaster app (Expo)

```bash
pnpm --filter @harvesttown/roaster web     # in the browser
pnpm --filter @harvesttown/roaster ios     # iPhone Simulator (needs Xcode)
pnpm --filter @harvesttown/roaster dev     # menu: pick web, iOS or Android, or scan the QR code
```

- **In a browser:** opens at http://localhost:8081.
- **On your own phone:** install **Expo Go** from the App Store or Google Play, run the `dev` command, and scan the QR code. Your phone and Mac must be on the same Wi-Fi network.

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

The tests live in `packages/db/tests/` and run against the **local database**, so Docker Desktop and Supabase must be running.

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

Each test creates its own temporary lot and deletes it afterwards, so the seed data stays as it is. The access tests act as the test logins above, the same way requests from the apps arrive through the Supabase API.

### Testing against a different database

The tests use the local database by default. To point them somewhere else:

```bash
SUPABASE_DB_URL="postgresql://…" pnpm test
```

Never point the tests at the live production database: they write and delete data.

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
| Anything else odd after pulling changes                                      | Run `pnpm install`, then `pnpm db:reset`.                                             |
