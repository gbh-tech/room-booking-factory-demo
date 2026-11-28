#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Characterization: the repository carries a README naming the project.
test -s README.md
grep -q "room-booking-factory-demo" README.md
echo "ok smoke"
