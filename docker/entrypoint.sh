#!/bin/sh
set -eu

# Seed the demo data only when no database exists yet.
if [ ! -f "${DB_PATH:-data/rooms.db}" ]; then
  npm run seed
fi

exec "$@"
