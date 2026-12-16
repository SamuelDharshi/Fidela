#!/usr/bin/env bash
# Builds and starts (or updates) the stack. Usage: deploy/up.sh [compose options, e.g. --env-file FILE]
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose "$@" build
docker compose "$@" up -d --wait --wait-timeout 180
docker compose "$@" ps --format "table {{.Service}}\t{{.Status}}\t{{.Ports}}"
