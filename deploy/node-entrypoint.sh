#!/usr/bin/env bash
# Creates the wallet key on first start, writes the config, then runs fnn as the main process.
set -euo pipefail
: "${FIBER_SECRET_KEY_PASSWORD:?set it in .env}" "${RPC_ADDR:?}" "${P2P_PORT:?}"
umask 077
mkdir -p /data/ckb
if [ ! -f /data/ckb/key ]; then
  openssl rand -hex 32 > /data/ckb/key.new
  # Record the public funding address before fnn encrypts the key.
  ckb-cli util key-info --privkey-path /data/ckb/key.new > /data/key-info.txt
  mv /data/ckb/key.new /data/ckb/key
fi
# Official testnet config: own P2P port, RPC on the private address only, no public bootnodes.
sed -e "s#/ip4/0.0.0.0/tcp/8228\"#/ip4/0.0.0.0/tcp/$P2P_PORT\"#" \
    -e "s#127.0.0.1:8227#$RPC_ADDR#" \
    -e 's#announce_listening_addr: true#announce_listening_addr: false#' \
    -e 's#^  bootnode_addrs:#  bootnode_addrs: []#' \
    -e '/^    - "\/ip4\/.*\/p2p\//d' \
    /opt/fnn/testnet.yml > /data/config.yml
RUST_LOG="${RUST_LOG:-info}" exec fnn -c /data/config.yml -d /data
