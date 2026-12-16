#!/usr/bin/env bash
# Writes .env with random key passwords. Usage: deploy/make-env.sh your.domain
set -euo pipefail
cd "$(dirname "$0")/.."
[ -e .env ] && { echo ".env already exists; not overwriting it" >&2; exit 1; }
umask 077
printf 'DOMAIN=%s\nREPORTER_KEY_PASSWORD=%s\nFUND_KEY_PASSWORD=%s\n' \
  "${1:?usage: deploy/make-env.sh your.domain}" "$(openssl rand -hex 24)" "$(openssl rand -hex 24)" > .env
echo "wrote .env. Keep a private copy: without it the wallet keys cannot be opened."
