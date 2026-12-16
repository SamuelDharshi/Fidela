/** Long-running process: deadlines and node polling. Run exactly one. */
import { setTimeout as sleep } from "node:timers/promises";
import { config } from "./lib/config";
import { getDb } from "./lib/db";
import { holdLease, releaseLease, tick } from "./lib/engine";
import { FiberNode } from "./lib/fiber/rpc";

const nodes = { reporter: new FiberNode(config.reporterRpc), fund: new FiberNode(config.fundRpc) };
const log = (message: string) => console.log(`${new Date().toISOString()} ${message}`);

let stopping = false;
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => (stopping = true));

const me = `${process.pid}-${Date.now()}`;
let waiting = false;

log("worker started");
while (!stopping) {
  try {
    if (holdLease(getDb(), me)) {
      waiting = false;
      await tick(getDb(), nodes, log);
    } else if (!waiting) {
      waiting = true;
      log("another worker is running; standing by");
    }
  } catch (error) {
    log(`tick failed: ${String(error)}`);
  }
  await sleep(1000);
}
releaseLease(getDb(), me);
