#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Runs Vitest on the given test files, or the whole unit and API suite when none are given.
if [ "$#" -gt 0 ]; then
  npx vitest run "$@"
else
  npm test
fi
