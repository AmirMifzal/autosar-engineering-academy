import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 1360, height: 900 },
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (error) => errors.push(error.message));
  p.setDefaultTimeout(12000);
  await p.addInitScript(() => {
    // Count active browser intervals so an idle clock cannot hide a polling timer.
    const timers = new Set(),
      start = window.setInterval,
      stop = window.clearInterval;
    window.setInterval = (...args) => {
      const id = start(...args);
      timers.add(id);
      return id;
    };
    window.clearInterval = (id) => {
      timers.delete(id);
      stop(id);
    };
    window.activeTimers = () => timers.size;
  });
  await p.goto(new URL("../dist/index.html", import.meta.url).href);
  const nav = (title) =>
    p.locator("aside").getByTitle(title, { exact: true }).click();
  const transport = p.locator(".transport");
  const playback = (name) =>
    transport.getByRole("button", { name, exact: true }).click();
  const status = () =>
    p.evaluate(() => [
      document.querySelector(".transport code").textContent,
      document.querySelector(".can .toolbar small").textContent,
      window.activeTimers(),
    ]);
  const idle = async () => {
    await transport.getByText("Paused", { exact: true }).waitFor();
    const before = await status();
    assert.equal(before[2], 0);
    await p.waitForTimeout(350);
    assert.deepEqual(await status(), before);
    return before;
  };
  const car = p.locator(".showcar canvas");
  const marker = p.locator(".showcar .previewPins svg > g > g").first();
  await p.waitForSelector(".showcar g[transform]");
  const home = await marker.getAttribute("transform");
  const box = await car.boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await p.mouse.down();
  await p.mouse.move(box.x + box.width * 0.72, box.y + box.height / 2, {
    steps: 5,
  });
  await p.mouse.up();
  await p.waitForFunction(
    (value) =>
      document
        .querySelector(".showcar g[transform]")
        .getAttribute("transform") !== value,
    home,
  );
  await car.press("Home");
  await p.waitForFunction(
    (value) =>
      document
        .querySelector(".showcar g[transform]")
        .getAttribute("transform") === value,
    home,
  );
  await p
    .locator(".quickGrid")
    .getByText("CAN monitor", { exact: true })
    .click();
  assert.deepEqual(await idle(), ["0.00 s", "0 frames", 0]);
  await transport.getByTitle("Step 10 ms").click();
  const step = await idle();
  assert.equal(step[0], "0.01 s");
  assert.ok(parseInt(step[1]) >= 1);
  await playback("Start");
  await p.waitForFunction(
    () => document.querySelectorAll(".can tbody tr").length > 3,
  );
  await playback("Pause");
  const paused = await idle();
  assert.ok(parseFloat(paused[0]) > 0.01);
  await playback("Start");
  await nav("Dashboard");
  await nav("CAN monitor");
  assert.ok(parseInt((await idle())[1]) >= parseInt(paused[1]));
  await playback("Start");
  await transport.getByTitle("Reset").click();
  assert.deepEqual(await idle(), ["0.00 s", "0 frames", 0]);
  await nav("Lighting control");
  const lighting = p.locator(".preview-lighting canvas");
  await p.getByRole("button", { name: "On", exact: true }).click();
  await p
    .locator('.preview-lighting canvas[aria-label*="Headlights on"]')
    .waitFor();
  const lit = await lighting.screenshot();
  await p.getByRole("button", { name: "Off", exact: true }).click();
  await p
    .locator('.preview-lighting canvas[aria-label*="Headlights off"]')
    .waitFor();
  assert.ok(!lit.equals(await lighting.screenshot()));
  await p.getByTitle("Toggle ECU labels").click();
  assert.equal(
    await p.locator(".preview-lighting .pin").first().isVisible(),
    false,
  );
  await p.getByTitle("Toggle ECU labels").click();
  await p.locator(".preview-lighting .bcm").tap();
  await nav("CAN monitor");
  assert.ok(parseInt((await idle())[1]) > 0);
  await nav("Virtual vehicle");
  await p.locator(".preview-drive canvas").waitFor();
  await p.getByRole("button", { name: "Start engine" }).click();
  await p
    .locator('.preview-drive canvas[aria-label*="Headlights on"]')
    .waitFor();
  await nav("Foundations");
  const frame = p.frameLocator("iframe");
  await frame.locator(".preview-foundations canvas").waitFor();
  await frame.getByLabel("Headlight switch").click();
  await frame
    .locator('.preview-foundations canvas[aria-label*="Headlights on"]')
    .waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Live 3D previews and manual CAN capture, reset, re-entry and idle timers passed",
  );
} finally {
  await browser.close();
}
