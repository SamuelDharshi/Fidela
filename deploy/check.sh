#!/usr/bin/env bash
# Run on the server after deploy/up.sh. Usage: deploy/check.sh [compose options]
set -uo pipefail
cd "$(dirname "$0")/.."
dc() { docker compose "$@"; }
ARGS=("$@")
DOMAIN=$(dc "${ARGS[@]}" config | sed -n 's/^ *DOMAIN: //p' | head -1)

echo "== HTTPS"
curl -ksS -o /dev/null -w "https://$DOMAIN/ -> %{http_code}\n" "https://$DOMAIN/"
curl -ksS -w "  <- /api/health %{http_code}\n" "https://$DOMAIN/api/health"
curl -sS -o /dev/null -w "http://$DOMAIN/ -> %{http_code} %{redirect_url}\n" "http://$DOMAIN/"

echo "== published ports (only 80 and 443 should appear)"
docker ps --filter label=com.docker.compose.project --format '{{.Names}} {{.Ports}}' | grep -- '->'

echo "== web app must not reach a node"
dc "${ARGS[@]}" exec -T web node -e "fetch('http://10.88.0.11:8237',{signal:AbortSignal.timeout(4000)}).then(()=>console.log('REACHABLE (bad)'),()=>console.log('not reachable (good)'))"

echo "== backups"
dc "${ARGS[@]}" exec -T backup sh -c 'ls /backups /backups/keys'

echo "== automatic restart after a crash"
before=$(docker inspect -f '{{.RestartCount}}' "$(dc "${ARGS[@]}" ps -q web)")
dc "${ARGS[@]}" exec -T web sh -c 'kill -TERM $(pgrep -f "next-server|next start" | head -1) 2>/dev/null || kill -TERM 1' || true
sleep 15
after=$(docker inspect -f '{{.RestartCount}}' "$(dc "${ARGS[@]}" ps -q web)")
echo "web restarts: $before -> $after"
curl -ksS -o /dev/null -w "after restart: %{http_code}\n" "https://$DOMAIN/"
