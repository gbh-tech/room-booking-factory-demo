#!/bin/sh
# Seed the demo data only when no database exists. Seeds into a temp file next to
# the target so a failed seed (for example an invalid APP_NOW) leaves nothing behind.
set -eu

DB_PATH="${DB_PATH:-data/rooms.db}"

if [ -e "$DB_PATH" ]; then
  exit 0
fi

tmp="$DB_PATH.seeding"
rm -f "$tmp" "$tmp-journal"

if DB_PATH="$tmp" npm run seed; then
  mv "$tmp" "$DB_PATH"
else
  rm -f "$tmp" "$tmp-journal"
  echo "Seeding failed; no database was created" >&2
  exit 1
fi
