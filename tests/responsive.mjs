import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(5500);
  await p.goto(new URL("../dist/index.html", import.meta.url).href);
  const tap = (name, where = p) =>
    where.getByRole("button", { name, exact: true }).tap();
  const dock = (name) => tap(name, p.locator(".dock"));
  const lab = async (name) => {
    await dock("Labs");
    await tap(name, p.locator(".labSheet"));
    await p.locator(".labSheet").waitFor({ state: "hidden" });
  };
  const size = async (width, height) => {
    await p.setViewportSize({ width, height });
    await p
      .locator(".dock")
      .waitFor({ state: width <= 920 ? "visible" : "hidden" });
  };
  const show = async (text) =>
    p.getByText(text, { exact: true }).first().waitFor();
  await dock("Learn");
  await p.getByLabel("Choose level").selectOption("2");
  await p.getByLabel("Choose lesson").selectOption("1");
  await show("Bit packing and freshness");
  await dock("Modules");
  await tap("Com");
  await tap("Open lesson", p.getByRole("dialog"));
  await show("Contract simulator");
  await lab("Lighting control");
  await tap("On");
  await show("2.4 A");
  await p.locator(".plot").tap();
  await show("Paused");
  await p.locator(".sampleReader input").fill("12");
  await p.locator(".cursor").waitFor();
  const read = () => p.locator(".sampleReader code").innerText();
  const sample = await read();
  await size(844, 390);
  assert.equal(await read(), sample);
  await p.getByTitle("Expand scope").tap();
  await p.locator(".scope.full").waitFor();
  await p.getByTitle("Restore scope").tap();
  await size(390, 844);
  await tap("Resume");
  await show("Live");
  await lab("CAN monitor");
  await p.getByLabel("CAN identifier").selectOption("801");
  await p.locator(".can tbody tr").first().tap();
  await show("LightingCmd");
  await p.locator(".backToFrames").tap();
  await lab("OS scheduler");
  await p.locator(".slotControl input").fill("23");
  await show("23 ms");
  await dock("More");
  await p.getByLabel("Close menu").tap();
  await dock("Home");
  await p.getByTitle("Search", { exact: true }).tap();
  await p.locator(".searchBox input").fill("NvM");
  await p.locator(".searchBox .row").first().tap();
  await p.getByText("NVRAM Manager", { exact: false }).first().waitFor();
  await dock("More");
  await size(1024, 768);
  await p
    .locator("aside .navbody")
    .getByText("Dashboard", { exact: true })
    .tap();
  await p.getByLabel("Next courses").tap();
  await p.waitForFunction(
    () => document.querySelector(".courseCards").scrollLeft > 0,
  );
  const names = await p
    .locator(".navbody button")
    .evaluateAll((btns) => btns.map((el) => el.title));
  for (const [w, h] of [
    [320, 568],
    [360, 800],
    [375, 812],
    [390, 844],
    [430, 932],
    [535, 768],
    [680, 820],
    [741, 820],
    [768, 1024],
    [844, 390],
    [920, 720],
    [945, 780],
    [1024, 768],
    [1180, 820],
    [1440, 900],
  ]) {
    await size(w, h);
    for (const name of names) {
      // Trigger the same navigation handler to sweep the full viewport matrix after the touch flows.
      await p
        .locator(".navbody")
        .getByTitle(name, { exact: true })
        .evaluate((el) => el.click());
      await p
        .locator("main")
        .evaluate(
          () =>
            new Promise((resolve) =>
              requestAnimationFrame(() =>
                requestAnimationFrame(() => resolve(true)),
              ),
            ),
        );
      const overflow = await p.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      assert.equal(overflow, 0, name + " overflows at " + w + "px");
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    "Touch navigation, trace review, rotation, decoder, scheduler and 285 layout checks passed",
  );
} finally {
  await browser.close();
}
