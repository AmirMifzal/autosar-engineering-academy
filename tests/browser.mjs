import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  const err = [];
  p.on("pageerror", (e) => {
    err.push(e);
    console.error(e);
  });
  p.setDefaultTimeout(4000);
  await p.goto(new URL("../dist/index.html", import.meta.url).href);
  const nav = async (n) =>
    p.locator("aside").getByTitle(n, { exact: true }).click();
  const btn = (n) =>
    p.getByRole("button", { name: n, exact: true }).first().click();
  const see = async (n) => p.getByText(n, { exact: false }).first().waitFor();
  await btn("Launch simulator");
  await see("Gateway routing");
  await nav("Dashboard");
  await p
    .locator(".quickGrid")
    .getByText("Virtual vehicle", { exact: true })
    .click();
  await btn("Start engine");
  await p.waitForTimeout(450);
  await btn("Pause");
  await btn("Replay");
  await nav("Learning path");
  await p.getByTitle("Bookmark", { exact: true }).click();
  await btn("Complete & continue");
  await nav("Modules");
  await p.getByRole("button", { name: "Com", exact: true }).first().click();
  await btn("Open lesson");
  await see("Contract simulator");
  await btn("Beginner");
  await see("Com_SendSignal");
  await nav("Process explorer");
  await btn("Animate");
  await btn("Show fault path");
  await see("Exception");
  await nav("Bench labs");
  await see("0x4B");
  await btn("E2E protection");
  await btn("Send frame");
  await btn("Send frame");
  await see("VALID");
  await btn("NvM storage");
  await btn("WriteAll");
  await btn("Complete next job");
  await btn("Power cycle");
  await see("Queue discarded");
  await btn("XCP");
  await btn("Connect");
  await btn("Start DAQ");
  await see("DTO  01");
  await btn("BswM & ComM");
  await btn("Ignition · OFF");
  await btn("Confirm bus mode");
  await see("Start lighting");
  await nav("Diagnostics");
  await btn("Extended session");
  await btn("Read demo VIN");
  await p.locator("summary").first().click();
  await see("FC ‹");
  await nav("Lighting control");
  await btn("On");
  await see("2.4 A");
  await btn("Pause");
  await p.getByTitle("Step 10 ms").click();
  const start = async (n) => {
    await nav("Missions");
    await p.locator("main .cards .primary").nth(n).click();
  };
  const won = async () => {
    await see("✓ Completed");
    await btn("Exit mission");
  };
  const range = async (el, v) =>
    el.evaluate((x, v) => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      ).set.call(x, v);
      x.dispatchEvent(new Event("input", { bubbles: true }));
    }, v);
  await start(0);
  await range(p.locator("#light"), 150);
  await see("2.4 A");
  await range(p.locator("#light"), 400);
  await won();
  await start(1);
  for (let j = 0; j < 7; j++) await btn("Next hop");
  await won();
  await start(2);
  await btn("Read stored DTCs");
  await p.getByLabel("Fault injection").selectOption("None");
  await p.waitForTimeout(240);
  await btn("Clear all DTCs");
  await won();
  await start(3);
  await btn("Start");
  await p.locator("tbody tr").filter({ hasText: "0x321" }).first().click();
  await nav("Configuration");
  await p.locator(".param input").nth(5).fill("0");
  await btn("Apply changes");
  await won();
  await start(4);
  await p.locator(".dtc button").nth(1).click();
  await p.getByLabel("Fault injection").selectOption("None");
  await won();
  await start(5);
  await p.locator(".param input").nth(3).fill("150");
  await btn("Apply changes");
  await btn("Run checks");
  await won();
  await start(6);
  await btn("Reset");
  await btn("Verify schedule");
  await won();
  await nav("Knowledge check");
  for (let k = 0; k < 10; k++) {
    await p.locator(".choice").first().click();
    await btn(k === 9 ? "View results" : "Next question");
  }
  await p.reload();
  await see("7/7");
  await nav("Dashboard");
  await see("From pedal to motion");
  await p.getByTitle("Toggle theme").click();
  await p.keyboard.press("Control+k");
  await p.locator(".searchBox input").fill("NvM");
  await p.keyboard.press("Enter");
  await see("NVRAM Manager");
  await p.setViewportSize({ width: 375, height: 812 });
  for (const item of await p.locator(".navbody button").all()) {
    await p.getByTitle("Toggle sidebar").click();
    await item.click();
    await p.waitForTimeout(100);
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      await item.getAttribute("title"),
    );
  }
  const lab = p.frameLocator("iframe");
  await lab.getByText("Headlight.c", { exact: false }).first().waitFor();
  await lab.getByRole("button", { name: "Live trace", exact: true }).click();
  await lab.locator(".layer").first().waitFor();
  assert.equal(err.length, 0);
  console.log(
    "19 mobile routes, seven missions, labs, quiz, progress, theme and search passed",
  );
} finally {
  await browser.close();
}
