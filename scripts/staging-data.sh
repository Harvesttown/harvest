#!/bin/sh
# Loads supabase/staging-data.sql (catalogue only: no logins) into the staging
# database. Safe to run again: rows that already exist are left alone.
#
#   pnpm staging:data
#
# It asks for the staging connection string (input hidden, never saved):
# Supabase dashboard → Connect → "Session pooler" URI, with your database
# password in place of [YOUR-PASSWORD]. Uses the psql inside the local Supabase
# container, so `pnpm supabase start` must be running.
#
# No Docker? Paste supabase/staging-data.sql into the dashboard's SQL Editor instead.
set -eu

if [ -z "${STAGING_DB_URL:-}" ]; then
  printf "Staging connection string (hidden): "
  stty -echo
  read -r STAGING_DB_URL
  stty echo
  echo
fi

case "$STAGING_DB_URL" in
  *127.0.0.1* | *localhost*)
    echo "That is the local database. Use the staging connection string." >&2
    exit 1
    ;;
esac

docker exec -i supabase_db_harvesttown \
  psql "$STAGING_DB_URL" -v ON_ERROR_STOP=1 -q -f - < "$(dirname "$0")/../supabase/staging-data.sql"
echo "Staging data loaded."
