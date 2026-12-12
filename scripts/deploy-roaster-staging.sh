#!/bin/sh
# Builds the roaster web app against STAGING Supabase and deploys it to EAS Hosting.
#
#   pnpm deploy:roaster          # preview deploy (its own one-off address)
#   pnpm deploy:roaster --prod   # the fixed staging address (name.expo.app)
#
# Needs apps/roaster/.env.staging (copy .env.staging.example) and `npx eas-cli@latest login`.
set -eu

cd "$(dirname "$0")/../apps/roaster"

if [ ! -f .env.staging ]; then
  echo "Missing apps/roaster/.env.staging: copy .env.staging.example and fill it in." >&2
  exit 1
fi

# Values exported here win over .env.local, which points at the local stack.
set -a
. ./.env.staging
set +a

case "${EXPO_PUBLIC_SUPABASE_URL:-}" in
  https://*.supabase.co) ;;
  *)
    echo "EXPO_PUBLIC_SUPABASE_URL in .env.staging must be https://<ref>.supabase.co" >&2
    exit 1
    ;;
esac
case "${EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY:-}" in
  sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH | "" | *...)
    echo "Put the staging project's publishable key in .env.staging" >&2
    exit 1
    ;;
  sb_secret_*)
    echo "That is a SECRET key. Use the publishable key (sb_publishable_...)." >&2
    exit 1
    ;;
esac

npx expo export --platform web --clear
npx eas-cli@latest deploy "$@"
