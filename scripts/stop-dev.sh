#!/usr/bin/env bash
set -euo pipefail

PORTS="${PORTS:-5173 8787}"

for port in $PORTS; do
  pids="$(lsof -ti tcp:"$port" || true)"
  if [[ -n "$pids" ]]; then
    echo "[stop-dev] stopping port $port: $pids"
    kill $pids || true
    sleep 1

    remaining="$(lsof -ti tcp:"$port" || true)"
    if [[ -n "$remaining" ]]; then
      echo "[stop-dev] force killing port $port: $remaining"
      kill -9 $remaining || true
    fi
  else
    echo "[stop-dev] port $port is free"
  fi
done
