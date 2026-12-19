import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";

const data = JSON.parse(
  readFileSync(new URL("../src/network/network.json", import.meta.url), "utf8"),
);
const url = new URL("../dist/index.html#network-3d", import.meta.url).href;
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    hasTouch: true,
    viewport: { width: 1440, height: 925 },
    deviceScaleFactor: 2.5,
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(10000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const find = (s) => p.locator(s);
  const button = (name) => p.getByRole("button", { name, exact: true }).first();
  const click = (name) => button(name).click();
  const check = async (s, t) => {
    assert.ok(
      (await find(s).first().innerText()).includes(t),
      s + " missing " + t,
    );
  };
  await p.goto(url);
  const canvas = find(".netViewport canvas");
  await canvas.waitFor();
  assert.ok(
    await canvas.evaluate(
      (c) =>
        c.width <= c.clientWidth * 2 + 1 &&
        getComputedStyle(c).touchAction === "none",
    ),
  );
  const active = () => find(".netGroup button[aria-current=step]").innerText();

  await check(".netFrameTitle", "BrakeStatus");
  for (const label of ["SWC", "RTE", "COM", "PduR", "CanIf", "CanDrv"]) {
    assert.equal(await active(), label);
    await click("Next step");
  }
  assert.equal(await active(), "CAN");
  await find(".netPacket:not([hidden])").first().waitFor();
  await click("Close inspector");
  const packet = find(".netPacket:not([hidden])").first();
  const tapCenter = async (target) => {
    const rect = await target.boundingBox();
    assert.ok(rect);
    await p.touchscreen.tap(rect.x + rect.width / 2, rect.y + rect.height / 2);
  };
  await p.waitForTimeout(240);
  await tapCenter(packet);
  await find(".netDetails").waitFor();
  assert.equal(await active(), "CAN");
  await click("Play");
  const before = await packet.boundingBox();
  await p.waitForTimeout(450);
  await click("Pause");
  const after = await packet.boundingBox();
  assert.ok(
    Math.hypot(before.x - after.x, before.y - after.y) > 1,
    "packet moved",
  );
  await click("Next step");
  assert.equal(await active(), "CanDrv");
  await click("2 · LIN");
  await check(".netFrameTitle", "RearLampCmd");
  await click("Steering input");
  await check(".netDecode", "45.0");
  await click("Gateway routing");
  await check(".netDecode", "72 km/h");
  await click("Step 10 Route PduR");
  await check(".netExplanation", "unchanged");
  const can = await find(".netHex").innerText();
  await click("Next step");
  assert.equal(await active(), "SoAd");
  assert.equal(await find(".netHex").innerText(), can);
  await check(".netMeta", "UDP 30501");
  await click("Step 15 Bus Ethernet");
  await find(".netPacket:not([hidden])").first().waitFor();
  await find(".netFilters button").getByText("LIN", { exact: true }).click();
  await find(".netPacket:not([hidden])").first().waitFor({ state: "hidden" });
  await click("Show hidden Ethernet transmission");
  await find(".netPacket:not([hidden])").first().waitFor();
  await click("Brake pedal");
  for (const n of data.ecus) {
    await p.getByLabel("Inspect ECU", { exact: true }).selectOption(n.id);
    await check(".netRole", n.role);
  }
  await p.getByLabel("Camera preset").selectOption("1");
  await p.getByLabel("Camera preset").selectOption("2");
  await p.getByLabel("Camera preset").selectOption("0");
  await find("#network-fade").fill("100");
  await check(".netXray output", "100%");
  await find("#network-fade").fill("0");
  await check(".netXray output", "0%");
  await find("#network-fade").fill("62");
  await p.setViewportSize({ width: 390, height: 844 });
  await find(".netHandle[aria-expanded=false]").waitFor();
  await p.waitForTimeout(300);
  await tapCenter(find('[data-ecu="engine"]'));
  await find(".netHandle[aria-expanded=true]").waitFor();
  await check(".netRole", "torque");
  await find(".netSheetControls button[title='Next step']").tap();
  assert.equal(await active(), "RTE");
  await find(".netHandle").tap();
  assert.ok(
    await find(".netFilters button,.netScenarios button").evaluateAll(
      (controls) =>
        controls.every((c) => c.offsetWidth >= 44 && c.offsetHeight >= 44),
    ),
  );
  await p.getByTitle("Toggle theme").tap();
  await check(".netCurrent", "TorqueActual");
  await p.goto(
    new URL("../dist/network.html?theme=night", import.meta.url).href,
  );
  await canvas.waitFor();
  assert.equal(await find("aside").count(), 0);
  assert.equal(
    await find(".networkEmbed").evaluate(
      (node) => getComputedStyle(node).colorScheme,
    ),
    "dark",
  );
  const startPoint = await find('[data-ecu="engine"]').boundingBox();
  const rect = await canvas.boundingBox();
  await p.mouse.move(rect.x + rect.width * 0.3, rect.y + rect.height * 0.09);
  await p.mouse.down();
  await p.mouse.move(rect.x + rect.width * 0.66, rect.y + rect.height * 0.09, {
    steps: 6,
  });
  await p.mouse.up();
  await p.waitForTimeout(250);
  const moved = await find('[data-ecu="engine"]').boundingBox();
  assert.ok(
    Math.hypot(startPoint.x - moved.x, startPoint.y - moved.y) > 20,
    "Camera orbits",
  );
  await click("Reset view");
  await p.waitForTimeout(350);
  const restored = await find('[data-ecu="engine"]').boundingBox();
  assert.ok(Math.abs(startPoint.x - restored.x) < 2, "Camera resets");
  await p
    .getByRole("button", { name: "Inspect Powertrain ECU", exact: true })
    .tap();
  await check(".netRole", "torque");
  await find(".netHandle").tap();
  const touchSession = await p.context().newCDPSession(p);
  const touch = (type, points) =>
    touchSession.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    });
  const distance = async () => {
    const a = await find('[data-ecu="engine"]').boundingBox(),
      b = await find('[data-ecu="lamp"]').boundingBox();
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const span = await distance();
  const tag = await find(".netPins button:not([hidden])").first().boundingBox();
  const x = tag.x + tag.width / 2,
    y = tag.y + tag.height / 2;
  const other = x > 195 ? x - 100 : x + 100,
    sign = x > 195 ? 1 : -1;
  await touch("touchStart", [
    [other, y],
    [x, y],
  ]);
  for (let i = 1; i <= 5; i++)
    await touch("touchMove", [
      [other - sign * i * 7, y],
      [x, y],
    ]);
  await touch("touchEnd", []);
  await p.waitForTimeout(400);
  assert.ok(
    (await distance()) > span * 1.15,
    "Pinch zoom works over ECU labels",
  );
  await p.close();
  const fallback = await browser.newPage();
  await fallback.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await fallback.goto(url);
  await fallback.getByText("3D view unavailable", { exact: false }).waitFor();
  await fallback.locator(".netPlay").first().click();
  await fallback
    .locator(".netGroup [aria-current]")
    .getByText("RTE")
    .waitFor({ timeout: 5000 });
  assert.deepEqual(errors, []);
  console.log(
    "3D network, physical packets, route, ECU samples, touch, day/night and WebGL fallback passed",
  );
} finally {
  await browser.close();
}
