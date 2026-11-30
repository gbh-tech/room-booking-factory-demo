#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Seeds a fresh preview database, builds the web app and serves it in the foreground.
export DB_PATH=data/preview.db
# Odin polls the URL declared in factory/environment.yml as is. 4700 sits outside the ports Odin
# hands its verifier lanes (3000+, 4173+, 5173+), which share one network. FACTORY_PREVIEW_PORT is
# a legacy-mode lane port, so it must not move this server off the declared port.
export PORT=4700
export APP_NOW="${APP_NOW:-2026-12-01T10:40}"
rm -f "$DB_PATH"
npm run seed
npm run build
exec npm run start
