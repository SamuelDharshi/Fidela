import { defineConfig } from "@playwright/test";

/** Needs both nodes, `npm start` and `npm run worker` running: these tests use the real testnet. */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 6 * 60_000,
  expect: { timeout: 30_000 },
  workers: 2,
  reporter: "list",
  use: {
    baseURL: process.env.APP_URL ?? "http://127.0.0.1:3000",
    // Only for a local Docker test, where Caddy issues its own certificate.
    ignoreHTTPSErrors: process.env.APP_URL === "https://localhost",
  },
  projects: [
    { name: "mobile", use: { viewport: { width: 375, height: 740 }, hasTouch: true } },
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
  ],
});
