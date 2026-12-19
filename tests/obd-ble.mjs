import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage({ viewport: { width: 1376, height: 810 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(12000);
  await p.addInitScript(() => {
    const device = new EventTarget(),
      rx = new EventTarget();
    Object.assign(rx, {
      properties: { notify: true },
      startNotifications: async () => {},
    });
    window.commands = [];
    let waiting = false;
    const tx = {
      properties: { write: true },
      async writeValueWithResponse(data) {
        if (waiting) throw Error("overlapping command");
        waiting = true;
        const command = new TextDecoder().decode(data).trim();
        window.commands.push(command);
        let reply =
          window.nextReply ||
          {
            ATZ: "ATZ\rELM327 v1.5",
            ATE0: "OK",
            ATL0: "OK",
            ATSP0: "OK",
            "010C": "41 0C 0D 20",
            "010D": "41 0D 64",
            "0105": "41 05 80",
            "0111": "NO DATA",
            "03": "43 01 01 33",
          }[command];
        window.nextReply = null;
        for (const chunk of [reply, "\r", ">"]) {
          await new Promise((resolve) => setTimeout(resolve, 10));
          rx.value = new DataView(new TextEncoder().encode(chunk).buffer);
          rx.dispatchEvent(new Event("characteristicvaluechanged"));
        }
        await new Promise((resolve) => setTimeout(resolve, 15));
        waiting = false;
      },
    };
    device.gatt = {
      connect: async () => device,
      disconnect() {},
      getPrimaryService: async () => ({
        getCharacteristics: async () => [rx, tx],
      }),
    };
    device.gatt.connect = async () => device.gatt;
    window.linkLost = () =>
      device.dispatchEvent(new Event("gattserverdisconnected"));
    Object.defineProperty(navigator, "bluetooth", {
      value: { requestDevice: async () => device },
    });
  });
  await p.goto(new URL("../dist/index.html", import.meta.url).href);
  await p
    .locator("aside")
    .getByTitle("Virtual vehicle", { exact: true })
    .click();
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const link = () => click("Connect Vehicle (BLE)");
  await link();
  await p.getByText("NO DATA", { exact: false }).first().waitFor();
  assert.match(await p.locator(".obdStats").innerText(), /840/);
  assert.deepEqual((await p.evaluate(() => window.commands)).slice(0, 8), [
    "ATZ",
    "ATE0",
    "ATL0",
    "ATSP0",
    "010C",
    "010D",
    "0105",
    "0111",
  ]);
  await click("Read DTCs (Mode 03)");
  await p.locator(".obdCodes").waitFor();
  await click("Clear DTCs (04)");
  await click("Cancel");
  await p.evaluate(() => window.linkLost());
  await p
    .getByText("Bluetooth connection lost", { exact: false })
    .first()
    .waitFor();
  await link();
  await p.getByText("Pause OBD", { exact: true }).waitFor();
  await p.evaluate(() => (window.nextReply = "UNABLE TO CONNECT"));
  await p.getByText("Check ignition", { exact: false }).first().waitFor();
  const sent = await p.evaluate(() => window.commands);
  assert.ok(!sent.includes("04"));
  assert.equal(sent.filter((c) => c === "03").length, 1);
  assert.deepEqual(errors, []);
  console.log(
    "Mocked live BLE transport, link interruption and reconnect passed",
  );
} finally {
  await browser.close();
}
