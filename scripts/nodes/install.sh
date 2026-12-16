#!/usr/bin/env bash
# Installs fnn and ckb-cli and creates the two testnet node folders. Safe to re-run.
# Keys and passwords stay in $FIDELA_HOME (Linux home), never in the project folder.
set -euo pipefail

FIDELA_HOME="${FIDELA_HOME:-$HOME/.fidela}"
FNN_TAR=fnn_v0.10.1-x86_64-linux.tar.gz
FNN_SHA=4baa27eb38ff8b326717877061aeaae6230f4de81c23ec7d9debbf8f2a477b99
CLI_DIR=ckb-cli_v2.0.0_x86_64-unknown-linux-gnu
CLI_SHA=f61ea734a50f4ce91c058b92175950bcb2042847304480123f487d64214d3082

umask 077
mkdir -p "$FIDELA_HOME"/{dl,bin}
cd "$FIDELA_HOME/dl"

fetch() { # url file sha256
  [ -f "$2" ] || curl -fsSL -o "$2" "$1"
  echo "$3  $2" | sha256sum -c -
}
fetch "https://github.com/nervosnetwork/fiber/releases/download/v0.10.1/$FNN_TAR" "$FNN_TAR" "$FNN_SHA"
fetch "https://github.com/nervosnetwork/ckb-cli/releases/download/v2.0.0/$CLI_DIR.tar.gz" "$CLI_DIR.tar.gz" "$CLI_SHA"

rm -rf fnn cli && mkdir fnn cli
tar -xzf "$FNN_TAR" -C fnn
tar -xzf "$CLI_DIR.tar.gz" -C cli
install -m 700 "$(find fnn -type f -name fnn | head -1)" "$FIDELA_HOME/bin/fnn"
install -m 700 "$(find cli -type f -name ckb-cli | head -1)" "$FIDELA_HOME/bin/ckb-cli"
TEMPLATE="$(find "$FIDELA_HOME/dl/fnn" -path '*testnet*' -name '*.yml' | head -1)"

make_node() { # name p2p_port rpc_port
  local dir="$FIDELA_HOME/$1"
  mkdir -p "$dir/ckb"
  if [ ! -f "$dir/env" ]; then
    printf 'FIBER_SECRET_KEY_PASSWORD=%s\n' "$(openssl rand -hex 24)" > "$dir/env"
    openssl rand -hex 32 > "$dir/ckb/key"
    # Record the public funding address now: fnn encrypts the key file on first start.
    "$FIDELA_HOME/bin/ckb-cli" util key-info --privkey-path "$dir/ckb/key" > "$dir/key-info.txt"
  fi
  # Official testnet config, with: local-only P2P and RPC, own ports, no public bootnodes.
  # The two nodes only need each other, over one direct channel.
  sed -e "s#/ip4/0.0.0.0/tcp/8228\"#/ip4/127.0.0.1/tcp/$2\"#" \
      -e "s#127.0.0.1:8227#127.0.0.1:$3#" \
      -e 's#announce_listening_addr: true#announce_listening_addr: false#' \
      -e 's#^  bootnode_addrs:#  bootnode_addrs: []#' \
      -e '/^    - "\/ip4\/.*\/p2p\//d' \
      "$TEMPLATE" > "$dir/config.yml"
  echo "$1: p2p 127.0.0.1:$2, rpc 127.0.0.1:$3"
  grep -E 'testnet:|address' "$dir/key-info.txt" || cat "$dir/key-info.txt"
}

echo "template: $TEMPLATE"
make_node reporter 8228 8227
make_node fund 8238 8237
"$FIDELA_HOME/bin/fnn" --version
