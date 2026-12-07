#!/bin/sh
set -eu

tmp="$DB_PATH.seeding"
rm -f "$tmp" "$tmp-journal"

if [ ! -e "$DB_PATH" ]; then
  if DB_PATH="$tmp" npm run seed; then
    mv "$tmp" "$DB_PATH"
  else
    rm -f "$tmp" "$tmp-journal"
    echo "Seeding failed; no database was created" >&2
    exit 1
  fi
fi

exec npm start
