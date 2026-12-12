# Staging

A copy of Harvesttown on the internet, so the team and a few pilot roasters can
try it on their own phones and computers. It uses free tiers only:

| Part           | Host                             | Address (you pick the name)   |
| -------------- | -------------------------------- | ----------------------------- |
| Database, auth | Supabase (free, Sydney)          | `https://<ref>.supabase.co`   |
| Admin site     | Vercel (Hobby, free)             | `https://<name>.vercel.app`   |
| Roaster app    | EAS Hosting (free)               | `https://<name>.expo.app`     |
| On a phone     | The phone's browser (or Expo Go) | the roaster app address above |

Rules:

- **Never load `supabase/seed.sql` into staging.** Its test logins all use the
  same password. Staging gets `supabase/staging-data.sql` instead: farms,
  containers and lots, no people.
- **Never run `pnpm supabase config push`** against staging. It would copy the
  local settings (localhost addresses) over the hosted ones. Change auth
  settings in the dashboard instead (step 3).
- **Never run `db push --include-seed`.**
- Secret keys and the database password go only into the hosts' settings
  pages, your password manager or a prompt in your own terminal. Never into
  git, chat or a `.env.example`.
- The free Supabase project pauses after a week with no use. Open the
  dashboard and press Restore to wake it.

## 1. Supabase project

1. Sign up at supabase.com and create a project: name `harvesttown-staging`,
   region **Sydney (ap-southeast-2)**, Free plan. Save the database password
   in your password manager.
2. In a terminal at the repo root:

   ```bash
   pnpm supabase login      # opens the browser
   pnpm staging:link        # pick harvesttown-staging; asks for the database password
   pnpm staging:check       # dry run: lists the migrations it would apply
   pnpm staging:migrate     # applies them (answer y)
   ```

3. Load the starting catalogue. Local Supabase must be running (`pnpm supabase start`)
   because the script borrows its `psql`:

   ```bash
   pnpm staging:data
   ```

   It asks for the connection string: dashboard → **Connect** → **Session
   pooler** URI, with your database password in place of `[YOUR-PASSWORD]`.
   Your typing is hidden and nothing is saved. Running it again changes nothing.

   No Docker? Open the dashboard's **SQL Editor**, paste the whole of
   `supabase/staging-data.sql` and press Run.

Later migrations: `pnpm staging:check` then `pnpm staging:migrate`.

## 2. Admin site on Vercel

1. Sign up at vercel.com (Hobby plan).
2. From the repo root:

   ```bash
   npx vercel@latest login
   npx vercel@latest link    # create a new project, e.g. harvesttown-admin
   ```

3. In the Vercel dashboard → the project → **Settings**:
   - **Build and Deployment** → Root Directory: `apps/admin` (Framework: Next.js).
   - **Environment Variables**, for Production and Preview:

     | Name                                   | Value                                                |
     | -------------------------------------- | ---------------------------------------------------- |
     | `NEXT_PUBLIC_SUPABASE_URL`             | `https://<ref>.supabase.co`                          |
     | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys → publishable |
     | `SUPABASE_SECRET_KEY`                  | same page → secret key (mark it Sensitive)           |
     | `NEXT_PUBLIC_ROASTER_APP_URL`          | the roaster app address from step 4 (add it later)   |

4. Deploy from the repo root (the whole monorepo is uploaded; `.vercelignore`
   keeps `.env` files out):

   ```bash
   npx vercel@latest --prod
   ```

   Note the address, e.g. `https://harvesttown-admin.vercel.app`. After changing
   an environment variable, deploy again.

## 3. Supabase auth settings (dashboard)

Authentication → **URL Configuration**:

- Site URL: the admin address, e.g. `https://harvesttown-admin.vercel.app`.
  Invite emails link to `<Site URL>/auth/confirm`.
- Redirect URLs: add `https://harvesttown-admin.vercel.app/**`.

Authentication → **Sign In / Providers**:

- Email: on. **Allow new users to sign up: off** (people are invited only).
- Password: minimum length **10**, requirements **letters and digits**.

Authentication → **Emails** → **Invite user**:

- Subject: `You're invited to Harvesttown`
- Body: paste the whole of `supabase/templates/invite.html`.

**Emails to testers.** Supabase's built-in email sender is for trying things
out: it sends only a few emails an hour, and only to people in your Supabase
team. To invite pilot roasters, either add them as team members, or set up
your own sender under Authentication → Emails → SMTP settings. Resend's free
tier is one option.

## 4. Your admin login

1. Supabase dashboard → Authentication → Users → **Invite user** → your email.
2. Open the email and set a password. You land on "Your password is saved".
3. SQL Editor (replace the email address):

   ```sql
   insert into admins (user_id)
   select id from auth.users where email = 'you@example.com';
   ```

4. Log in at the admin address. Check the Lots and Requests pages.

## 5. Roaster app on EAS Hosting

1. Sign up at expo.dev (free).
2. Copy `apps/roaster/.env.staging.example` to `apps/roaster/.env.staging` and
   fill in the staging URL and **publishable** key (not the secret key).
3. From the repo root:

   ```bash
   npx eas-cli@latest login
   pnpm deploy:roaster           # first time: create the project, pick the name (name.expo.app)
   pnpm deploy:roaster --prod    # makes it the fixed address
   ```

   The first run adds the Expo project id to `apps/roaster/app.json`. That
   change is expected; keep it.

4. Open `https://<name>.expo.app`, then open a lot and **reload the page**. If
   the reload shows "not found", tell Claude: the web output then needs to
   change from `single` to `static`.
5. Put this address into Vercel's `NEXT_PUBLIC_ROASTER_APP_URL` and deploy the
   admin site again (`npx vercel@latest --prod`).

## 6. Try it

1. In the admin site: Roasters → Add roaster → open it → Send invite (your own
   second email address works).
2. They set a password from the email, then log in to the roaster app on their
   phone's browser at `https://<name>.expo.app`. Phones can add it to the home
   screen.
3. Walk through one order: hold bags → Confirm the hold on the admin Holds page
   → My coffee → request a release once the lot is in store → dispatch it on
   the admin Requests page.

Expo Go (optional, to see the native app instead of the web one): install
Expo Go on the phone, then:

```bash
cd apps/roaster
set -a && . ./.env.staging && set +a && npx expo start
```

and scan the QR code. The Mac and the phone must be on the same Wi-Fi.

## Updating staging

```bash
pnpm staging:check && pnpm staging:migrate   # new migrations
npx vercel@latest --prod                     # admin site
pnpm deploy:roaster --prod                   # roaster app
```
