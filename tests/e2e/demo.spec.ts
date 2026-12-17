import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/** Screenshot, plus: no WCAG A/AA violations and no sideways scrolling. */
async function checkScreen(page: Page, name: string) {
  // Let the fade-in animations finish, or contrast is measured on half-faded text.
  await page.waitForTimeout(1200);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect.soft(violations.map((v) => `${name}: ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect.soft(overflow, `${name} scrolls sideways`).toBeLessThanOrEqual(0);
  await page.screenshot({ path: `test-results/screens/${test.info().project.name}-${name}.png`, fullPage: true });
}

const main = (page: Page) => page.getByRole("main");

async function lockBond(page: Page) {
  await page.getByRole("button", { name: "Lock bond" }).click();
  await expect(page.getByRole("heading", { name: "Locked, not spent" })).toBeVisible();
  const code = await main(page).getByText(/^FDL-/).innerText();
  return { code, url: page.url() };
}

async function findInInbox(page: Page, code: string) {
  await page.getByLabel("Receipt code from the report").fill(code);
  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.getByText("Valid.")).toBeVisible();
}

test("a judge can see all three endings alone", async ({ page }) => {
  await page.goto("/");
  await checkScreen(page, "01-home");
  await page.getByRole("button", { name: "Get started" }).first().click();
  await expect(page.getByRole("heading", { name: "Your programme is ready" })).toBeVisible();
  await checkScreen(page, "02-demo-guide");

  // 1. Good faith, decided with the keyboard.
  const reporterUrl = (await page.getByRole("link", { name: "Open the reporter page" }).getAttribute("href"))!;
  await page.goto(reporterUrl);
  await expect(page.getByRole("button", { name: "Lock bond" })).toBeEnabled();
  await checkScreen(page, "03-reporter-page");
  const first = await lockBond(page);
  await checkScreen(page, "04-bond-locked");
  await page.goto("/inbox");
  await findInInbox(page, first.code);
  await checkScreen(page, "05-inbox");
  await page.getByRole("button", { name: /Good faith, refund bond/ }).press("Enter");
  await expect(page.getByText("Nothing is waiting")).toBeVisible();
  await expect(page.getByText("refunded to the reporter")).toBeVisible();
  await page.goto(first.url);
  await expect(page.getByRole("heading", { name: "Refunded" })).toBeVisible();
  await checkScreen(page, "06-refunded");

  // 2. Junk.
  await page.goto(reporterUrl);
  const second = await lockBond(page);
  await page.goto("/inbox");
  await findInInbox(page, second.code);
  await page.getByRole("button", { name: /Junk, bond/ }).click();
  await expect(page.getByRole("button", { name: "Confirm junk" })).toBeDisabled();
  await page.getByLabel("No evidence").check();
  await checkScreen(page, "07-junk-confirm");
  await page.getByRole("button", { name: "Confirm junk" }).click();
  await expect(page.getByText("Nothing is waiting")).toBeVisible();
  await expect(page.getByText("forfeited to the separate fund")).toBeVisible();
  await page.goto(second.url);
  await expect(page.getByRole("heading", { name: "Forfeited" })).toBeVisible();
  await checkScreen(page, "08-forfeited");

  // 3. No reply: nobody touches anything.
  await page.goto(reporterUrl);
  await lockBond(page);
  await expect(page.getByText("Automatic refund in")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Refunded" })).toBeVisible({ timeout: 4 * 60_000 });
  await expect(main(page).getByText("Nobody replied in time")).toBeVisible();
  await checkScreen(page, "09-timeout-refund");
  await page.goto("/stats");
  await expect(page.getByText("Not enough data")).toBeVisible();
  await checkScreen(page, "10-stats");
  await page.getByRole("link", { name: /^(How it works|Read the docs)$/ }).first().click();
  await expect(page.getByRole("heading", { name: "What you have to trust" })).toBeVisible();
  await checkScreen(page, "11-how-it-works");
});
