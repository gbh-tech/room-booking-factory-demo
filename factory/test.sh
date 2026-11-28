#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Runs the given test scripts, or every tests/*.test.sh when none are given.
if [ "$#" -gt 0 ]; then
  files=("$@")
else
  files=(tests/*.test.sh)
fi
for f in "${files[@]}"; do
  echo "== $f"
  bash "$f"
done
