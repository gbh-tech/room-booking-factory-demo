#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
npm ci
factory-env browser install
