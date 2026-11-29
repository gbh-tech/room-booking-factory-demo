#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Puts the running preview data back to the seeded state (the server keeps serving).
DB_PATH=data/preview.db APP_NOW="${APP_NOW:-2026-12-01T10:40}" npm run seed >/dev/null
