# Seeds the demo data when no database exists yet, then starts the app.
set -eu

db=${DB_PATH:-data/rooms.db}

if [ -e "$db" ]; then
  echo "Keeping existing database $db"
else
  rm -f "$db.seeding"
  # Seed into a temp file: a failed seed must not leave an empty database behind.
  if DB_PATH="$db.seeding" npm run seed; then
    mv "$db.seeding" "$db"
    echo "Seeded the demo data into $db"
  else
    rm -f "$db.seeding"
    echo "Error: seeding the demo data failed; not starting the app" >&2
    exit 1
  fi
fi

exec "$@"
