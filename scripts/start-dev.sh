#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PORTS="${PORTS:-5173 8787}"

cd "$ROOT_DIR"
mkdir -p "$ROOT_DIR/logs/$(date +%F)"

for port in $PORTS; do
  pids="$(lsof -ti tcp:"$port" || true)"
  if [[ -n "$pids" ]]; then
    echo "[start-dev] port $port is occupied by: $pids"
    kill $pids || true
    sleep 1

    remaining="$(lsof -ti tcp:"$port" || true)"
    if [[ -n "$remaining" ]]; then
      echo "[start-dev] force killing port $port: $remaining"
      kill -9 $remaining || true
    fi
  fi
done

echo "[start-dev] starting dev server"
exec npm run dev
