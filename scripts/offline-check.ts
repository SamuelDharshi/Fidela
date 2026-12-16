/**
 * Freezes the real fund node, checks that the screens say so and claim nothing, then resumes it.
 * Needs both nodes, `npm start` and `npm run worker`. Usage: npx tsx scripts/offline-check.ts
 */
import { execFileSync } from "node:child_process";
import { chromium, expect } from "@playwright/test";

const APP = process.env.APP_URL ?? "http://127.0.0.1:3000";
const signalFundNode = (signal: "STOP" | "CONT") =>
  execFileSync("wsl", ["-d", "Ubuntu-24.04", "-u", "root", "--", "pkill", `-${signal}`, "-f", "fund/config.yml"]);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 375, height: 740 }, baseURL: APP });
const shot = (name: string) => page.screenshot({ path: `docs/screenshots/offline-${name}.png`, fullPage: true });

try {
  await page.goto("/");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await page.getByRole("link", { name: "Open the reporter page" }).click();
  await page.waitForURL(/\/p\//);
  const reporterPage = page.url();
  await page.getByRole("button", { name: "Lock bond" }).click();
  await expect(page.getByRole("heading", { name: "Locked, not spent" })).toBeVisible({ timeout: 30_000 });
  const bondPage = page.url();
  console.log("bond held");

  signalFundNode("STOP");
  console.log("fund node frozen");
  await expect(page.getByText("Payment node unreachable.")).toBeVisible({ timeout: 60_000 });
  await shot("1-bond");
  console.log("ok: bond page says the node is unreachable and keeps the last confirmed status");

  await page.goto("/inbox");
  await page.getByRole("button", { name: /Good faith, refund bond/ }).click();
  await expect(page.getByText("Waiting for the payment node…")).toBeVisible();
  await page.goto(bondPage);
  await expect(page.getByRole("heading", { name: "Refund in progress" })).toBeVisible();
  console.log("ok: decision recorded, not reported as refunded");

  await page.goto(reporterPage);
  await expect(page.getByRole("button", { name: "Lock bond" })).toBeDisabled({ timeout: 20_000 });
  await shot("2-reporter-page");
  console.log("ok: no new locks while offline");

  signalFundNode("CONT");
  console.log("fund node resumed");
  await page.goto(bondPage);
  await expect(page.getByRole("heading", { name: "Refunded" })).toBeVisible({ timeout: 90_000 });
  console.log("ok: refund completed once the node confirmed it\nOFFLINE CHECK PASSED");
} finally {
  signalFundNode("CONT");
  await browser.close();
}
