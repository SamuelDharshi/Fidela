# Deploying Fidela

One x86_64 Linux server (Ubuntu 24.04), ports 80 and 443 open, and a name that points to it.
The pinned `fnn` and `ckb-cli` builds are x86_64 only, so an ARM server needs other downloads.

| Service | Job | Reachable from |
|---|---|---|
| caddy | HTTPS, certificate renewal | the internet (80, 443) |
| web | screens and API | caddy only |
| worker | the only caller of the nodes | nothing |
| reporter, fund | Fiber nodes | the private `nodes` network only |
| backup | database and key copies every 6 h | nothing (no network) |

## First deployment

```bash
apt-get update && apt-get install -y git docker.io docker-compose-v2 docker-buildx
git clone <your repository> fidela && cd fidela
bash deploy/make-env.sh your.domain      # writes .env; keep a private copy
bash deploy/up.sh
```

Fund both new wallets at https://faucet.nervos.org (addresses are printed by):

```bash
docker compose exec reporter cat /data/key-info.txt
docker compose exec fund cat /data/key-info.txt
```

When both claims have arrived, open the channel and check the deployment:

```bash
docker compose run --rm tools status.py
docker compose run --rm tools open_channel.py 5000
bash deploy/check.sh
```

## Running it

```bash
docker compose ps                 # health of every service
docker compose logs -f worker     # what moved, and why
git pull && bash deploy/up.sh     # update
docker compose exec web npx tsx scripts/create-programme.ts "Name"
```

Point a free uptime monitor at `https://your.domain/api/health`. It returns 503 when a node is
unreachable or the worker has stopped. Containers restart after a crash or reboot; a process that
is running but stuck is only reported, not restarted.

## Backups

The `backups` volume holds database copies and the encrypted wallet keys. It is on the same disk
as everything else, so copy it off the server:

```bash
docker compose cp backup:/backups ./fidela-backups
```

Node channel data is not backed up on purpose: restoring an old channel state can lose funds.
If it is lost, bonds still held are released by their time limit, and a new channel is opened.

Never run `docker compose down -v`: it deletes the wallets and channel data.
