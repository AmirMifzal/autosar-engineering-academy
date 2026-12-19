import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(7500);
  page.on("pageerror", console.error);
  await page.goto(new URL("../src/foundations/lab.html", import.meta.url).href);
  const click = (text) => page.getByText(text, { exact: true }).first().click();
  const control = (name) => page.getByLabel(name, { exact: true }).click();
  await page.locator(".layer").first().waitFor();
  console.log(await page.locator(".layer").first().boundingBox());
  await click("1×");
  await control("Headlight switch");
  await control("Pause");
  await control("Step");
  await control("Resume");
  await page.locator(".lit").waitFor();
  await control("Reset");
  await click("Explore");
  for (const row of await page.locator(".layer").all()) await row.click();
  await click("Assemble");
  for (const i of [3, 2, 1, 3, 2, 4])
    await page.getByLabel("Move up").nth(i).click();
  await click("Check order");
  await click("Debug");
  await page.locator(".layer").nth(2).click();
  await click("Quiz");
  for (const i of [1, 0, 2, 1, 2]) {
    await page.locator(".choice").nth(i).click();
    await page.locator(".primary").click();
  }
  await click("Score · 5 / 5");
  await page.reload();
  await click("100%");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(500);
  console.log("Mobile", await page.locator(".layer").first().boundingBox());
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
} finally {
  await browser.close();
}
