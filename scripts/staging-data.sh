#!/bin/sh
# Loads supabase/staging-data.sql (catalogue only: no logins) into the staging
# project linked with `pnpm staging:link`. Safe to run again: rows that already
# exist are left alone.
#
#   pnpm staging:data
#
# Goes through the Supabase CLI and your `pnpm supabase login`: no database
# password, no Docker. The CLI runs a single statement, so the file's inserts
# are wrapped in one DO block (all or nothing).
#
# Or paste supabase/staging-data.sql into the dashboard's SQL Editor and run it.
set -eu

root="$(cd "$(dirname "$0")/.." && pwd)"
target="${1:---remote}" # pass --local to try it on the local database

if [ "$target" = "--remote" ] && [ ! -f "$root/supabase/.temp/project-ref" ]; then
  echo "No linked project: run pnpm staging:link first." >&2
  exit 1
fi

tmp="$(mktemp -t staging-data).sql"
trap 'rm -f "$tmp"' EXIT
{
  echo 'do $staging$ begin'
  grep -vE '^(begin|commit);' "$root/supabase/staging-data.sql"
  echo 'end $staging$;'
} > "$tmp"

cd "$root"
pnpm --silent supabase db query $target -f "$tmp"
echo "Staging data loaded."
