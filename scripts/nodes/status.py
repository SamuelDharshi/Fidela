#!/usr/bin/env python3
"""Prints what both nodes and the CKB testnet report right now. Read-only."""
import json
import os
import urllib.request

CKB_RPC = "https://testnet.ckbapp.dev/"
NODES = {
    "reporter": os.environ.get("REPORTER_RPC", "http://127.0.0.1:8227"),
    "fund": os.environ.get("FUND_RPC", "http://127.0.0.1:8237"),
}


def rpc(url, method, params):
    body = json.dumps({"id": 1, "jsonrpc": "2.0", "method": method, "params": params}).encode()
    # A plain client name: some public endpoints reject Python's default one.
    req = urllib.request.Request(url, body, {"Content-Type": "application/json", "User-Agent": "fidela"})
    with urllib.request.urlopen(req, timeout=20) as res:
        reply = json.load(res)
    if "error" in reply:
        raise RuntimeError(f"{method}: {reply['error']}")
    return reply["result"]


def ckb(shannons):
    return f"{int(shannons, 16) / 1e8:,.8f} CKB"


def main():
    for name, url in NODES.items():
        print(f"== {name} ==")
        try:
            info = rpc(url, "node_info", [])
            print(f"version   {info['version']}")
            print(f"pubkey    {info['pubkey']}")
            print(f"peers     {int(info['peers_count'], 16)}")
            cells = rpc(CKB_RPC, "get_cells_capacity",
                        [{"script": info["default_funding_lock_script"], "script_type": "lock"}])
            print(f"on-chain  {ckb(cells['capacity']) if cells else '0 CKB'}")
            for ch in rpc(url, "list_channels", [{}])["channels"]:
                print(f"channel   {ch['channel_id']} {ch['state']['state_name']} "
                      f"local={ckb(ch['local_balance'])} remote={ckb(ch['remote_balance'])} "
                      f"pending_tlcs={len(ch['pending_tlcs'])}")
        except Exception as error:
            print(f"NOT AVAILABLE: {error}")


if __name__ == "__main__":
    main()
