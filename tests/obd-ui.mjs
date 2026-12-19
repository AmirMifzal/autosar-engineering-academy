import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 1360, height: 890 },
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(10000);
  await p.addInitScript(() =>
    Object.defineProperty(navigator, "bluetooth", { value: undefined }),
  );
  await p.goto(
    process.env.PAGES_TEST_URL ||
      new URL("../dist/index.html", import.meta.url).href,
  );
  const nav = (name) =>
    p.locator("aside").getByTitle(name, { exact: true }).click();
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const read = () => click("Read DTCs (Mode 03)");
  const clear = () => click("Clear DTCs (04)");
  const snap = async (name) => {
    if (process.env.OBD_SCREEN)
      await p.locator(".obd").screenshot({ path: name + ".png" });
  };
  await nav("Diagnostics");
  await p
    .getByRole("tab", { name: "Live Vehicle (OBD-II Input)", exact: true })
    .click();
  await p.getByText("Unsupported browser", { exact: false }).waitFor();
  await click("Demo Mode");
  const all = () => p.locator(".obdLog").innerText();
  await p
    .locator(".obdLog span")
    .filter({ hasText: "Throttle" })
    .first()
    .waitFor();
  assert.deepEqual(
    (await all())
      .match(/> (?:AT\w+|01\w+)/g)
      .reverse()
      .slice(0, 8),
    [
      "> ATZ",
      "> ATE0",
      "> ATL0",
      "> ATSP0",
      "> 010C",
      "> 010D",
      "> 0105",
      "> 0111",
    ],
  );
  await read();
  await p.locator(".obdCodes").waitFor();
  assert.match(
    await p.locator(".obdCodes").innerText(),
    /P0133.*P0301.*C0123.*U0100/,
  );
  await snap("obdDesktop");
  await nav("Virtual vehicle");
  await p.locator(".obd .webglReady").waitFor();
  for (const width of [320, 390, 740]) {
    await p.setViewportSize({ width, height: 844 });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (width === 390) await snap("obdMobile");
  }
  await clear();
  await click("Cancel");
  assert.doesNotMatch(await all(), /> 04/);
  await clear();
  await click("Confirm clear");
  await p.locator("dialog[open]").waitFor();
  await p.getByRole("checkbox").check();
  await click("Confirm clear");
  await p.getByText("Clear acknowledged", { exact: false }).first().waitFor();
  await read();
  await p.getByText("No stored DTCs", { exact: false }).first().waitFor();
  await click("Pause OBD");
  await p.setViewportSize({ width: 1360, height: 890 });
  await nav("CAN monitor");
  assert.equal((await all()).match(/> 04/g)?.length, 1);
  const paused = await all();
  await p.waitForTimeout(500);
  assert.equal(await all(), paused);
  await click("Resume OBD");
  await click("Disconnect");
  await p.locator(".transport").getByText("Paused").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "OBD demo, initialization, safety confirmation, shared values, mobile and monitor passed",
  );
} finally {
  await browser.close();
}
