#!/usr/bin/env python3
"""Connects the reporter node to the fund node and opens one private channel.

The reporter side funds it. The fund node auto-accepts and adds its own 99 CKB reserve.
Usage: open_channel.py [--connect-only] [funding_ckb]
"""
import os
import sys
import time

from status import NODES, ckb, rpc

REPORTER, FUND = NODES["reporter"], NODES["fund"]
args = [a for a in sys.argv[1:] if a != "--connect-only"]
funding_ckb = int(args[0]) if args else 1000

fund_pubkey = rpc(FUND, "node_info", [])["pubkey"]
rpc(REPORTER, "connect_peer", [{"address": os.environ.get("FUND_P2P", "/ip4/127.0.0.1/tcp/8238"), "save": True}])


def peers():
    return [p["pubkey"] for p in rpc(REPORTER, "list_peers", [])["peers"]]


for _ in range(15):
    if fund_pubkey in peers():
        break
    time.sleep(1)
else:
    sys.exit("reporter node is not connected to the fund node")
print(f"connected to fund node {fund_pubkey}")
if "--connect-only" in sys.argv:
    sys.exit(0)

if rpc(REPORTER, "list_channels", [{}])["channels"]:
    sys.exit("a channel already exists; see status.py")

opened = rpc(REPORTER, "open_channel",
             [{"pubkey": fund_pubkey, "funding_amount": hex(funding_ckb * 10**8), "public": False}])
print(f"requested {funding_ckb} CKB channel, temporary id {opened['temporary_channel_id']}")

last = None
for _ in range(120):
    time.sleep(5)
    channels = rpc(REPORTER, "list_channels", [{}])["channels"]
    state = channels[0]["state"]["state_name"] if channels else "NONE"
    if state != last:
        print(f"state: {state}")
        last = state
    if state == "ChannelReady":
        ch = channels[0]
        print(f"ready: {ch['channel_id']}")
        print(f"reporter can spend {ckb(ch['local_balance'])}, fund side {ckb(ch['remote_balance'])}")
        sys.exit(0)
sys.exit("channel not ready after 10 minutes; check the node logs")
