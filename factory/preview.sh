#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Seeds a fresh preview database, builds the web app and serves it in the foreground.
export DB_PATH=data/preview.db
export PORT="${FACTORY_PREVIEW_PORT:-5173}"
export APP_NOW="${APP_NOW:-2026-12-01T10:40}"
rm -f "$DB_PATH"
npm run seed
npm run build
exec npm run start
