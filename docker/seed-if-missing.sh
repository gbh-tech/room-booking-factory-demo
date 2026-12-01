# Seeds the demo data into a temporary file and moves it to $DB_PATH only on success; does nothing if the database exists.
set -eu

db="${DB_PATH:-data/rooms.db}"
[ -e "$db" ] && exit 0

tmp="$db.seeding"
rm -f "$tmp" "$tmp-journal"
if ! DB_PATH="$tmp" npm run seed; then
  rm -f "$tmp" "$tmp-journal"
  exit 1
fi
mv "$tmp" "$db"
