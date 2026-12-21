#!/usr/bin/env bash
# Builds the current web assets, starts counterspell-testserver with its deterministic
# dashboard fixture, captures after-state browser evidence, and stops the server.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

: "${DATABASE_URL:?set DATABASE_URL to a throwaway PostgreSQL database}"
PORT="${CS_TEST_PORT:-5198}"
export CS_TEST_PORT="$PORT"
export STATIC_DIR="${STATIC_DIR:-web/build}"

if [ "${SKIP_BUILD:-0}" != "1" ]; then
  (cd web && npm run build)
fi

cargo run -q -p counterspell-testserver &
SERVER_PID=$!
cleanup() {
  kill "$SERVER_PID" 2>/dev/null || true
  wait "$SERVER_PID" 2>/dev/null || true
}
trap cleanup EXIT

for _ in $(seq 1 120); do
  if curl -fsS "http://127.0.0.1:$PORT/api/health" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done
curl -fsS "http://127.0.0.1:$PORT/api/health" >/dev/null

node web/scripts/capture-dashboard-verification.mjs \
  --suite after \
  --base-url "http://127.0.0.1:$PORT" \
  --out verification/dashboard-redesign/after
