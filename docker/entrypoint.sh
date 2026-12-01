#!/bin/sh
set -eu

# Seed into a temp file and move it into place only on success, so a failed
# seed leaves no half-created database (openDb creates the file before seeding).
tmp="$DB_PATH.seeding"
rm -f "$tmp" "$tmp-journal"

if [ ! -e "$DB_PATH" ]; then
  mkdir -p "$(dirname "$DB_PATH")"
  if DB_PATH="$tmp" npm run seed; then
    mv "$tmp" "$DB_PATH"
  else
    rm -f "$tmp" "$tmp-journal"
    echo "Seeding failed; no database was created" >&2
    exit 1
  fi
fi

exec npm start
