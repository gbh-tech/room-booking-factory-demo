#!/bin/sh
set -eu

db="${DB_PATH:-data/rooms.db}"

if [ ! -e "$db" ]; then
  tmp="$db.seeding"
  rm -f "$tmp" "$tmp-journal"
  if DB_PATH="$tmp" npm run seed; then
    mv "$tmp" "$db"
  else
    rm -f "$tmp" "$tmp-journal"
    echo 'Seeding failed; no database was created' >&2
    exit 1
  fi
fi

exec "$@"
