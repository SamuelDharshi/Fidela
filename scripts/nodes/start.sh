#!/usr/bin/env bash
# Runs both fnn nodes in this terminal and restarts a node if it exits. Ctrl+C stops both.
# Logs: $FIDELA_HOME/<node>/fnn.log
set -uo pipefail
FIDELA_HOME="${FIDELA_HOME:-$HOME/.fidela}"

supervise() {
  local dir="$FIDELA_HOME/$1"
  set -a; . "$dir/env"; set +a
  trap 'kill "$pid" 2>/dev/null; exit 0' TERM INT
  while true; do
    RUST_LOG=info "$FIDELA_HOME/bin/fnn" -c "$dir/config.yml" -d "$dir" >>"$dir/fnn.log" 2>&1 &
    pid=$!
    echo "$1 started, pid $pid"
    wait "$pid"
    echo "$1 exited with code $?, restarting in 3s"
    sleep 3
  done
}

trap 'kill $(jobs -p) 2>/dev/null; wait; exit 0' EXIT INT TERM
supervise reporter &
supervise fund &
wait
