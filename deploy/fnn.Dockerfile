FROM ubuntu:24.04
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl openssl
WORKDIR /opt/fnn
# Same releases and checksums as scripts/nodes/install.sh
RUN curl -fsSL -o fnn.tar.gz https://github.com/nervosnetwork/fiber/releases/download/v0.10.1/fnn_v0.10.1-x86_64-linux.tar.gz \
 && curl -fsSL -o cli.tar.gz https://github.com/nervosnetwork/ckb-cli/releases/download/v2.0.0/ckb-cli_v2.0.0_x86_64-unknown-linux-gnu.tar.gz \
 && echo "4baa27eb38ff8b326717877061aeaae6230f4de81c23ec7d9debbf8f2a477b99  fnn.tar.gz" | sha256sum -c - \
 && echo "f61ea734a50f4ce91c058b92175950bcb2042847304480123f487d64214d3082  cli.tar.gz" | sha256sum -c - \
 && mkdir release cli && tar -xzf fnn.tar.gz -C release && tar -xzf cli.tar.gz -C cli \
 && install -m 755 "$(find release -type f -name fnn | head -1)" /usr/local/bin/fnn \
 && install -m 755 "$(find cli -type f -name ckb-cli | head -1)" /usr/local/bin/ckb-cli \
 && cp "$(find release -path '*testnet*' -name '*.yml' | head -1)" /opt/fnn/testnet.yml
COPY --chmod=755 node-entrypoint.sh /usr/local/bin/node-entrypoint
ENTRYPOINT ["node-entrypoint"]
