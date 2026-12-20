import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 1320, height: 860 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(8000);
  await p.goto(
    (process.env.PAGES_TEST_URL ||
      new URL("../dist/index.html", import.meta.url).href) + "#foundations",
  );
  const f = p.frameLocator("iframe");
  const tap = (name) => f.getByRole("button", { name, exact: true }).tap();
  const select = (name, val) =>
    f.getByRole("combobox", { name, exact: true }).selectOption(String(val));
  const see = (text) => f.getByText(text, { exact: false }).first().waitFor();
  await tap("Lab guide");
  await tap("Close guide");
  await tap("Step");
  const checkMode = async (name) => {
    assert.equal(await p.locator("header button.level").count(), 0);
    const modes = f.getByRole("group", { name: "Headlight learning mode" });
    assert.equal(await modes.getByRole("button").count(), 2);
    assert.equal(
      await modes.locator('[aria-pressed="true"]').innerText(),
      name,
    );
  };
  await checkMode("Beginner");
  await tap("Advanced");
  await checkMode("Advanced");
  await see("Engineering practice");
  await see("Switch input goes HIGH");
  await see("Headlight.c");
  await tap("Breakpoint line 3");
  await tap("Resume");
  await see("Breakpoint · IoHwAb input");
  await tap("Step into");
  await see("Inside IoHwAb input");
  await tap("Return");
  await tap("Breakpoint line 3");
  await tap("Resume");
  await see("Headlights ON");
  await tap("Live trace");
  await f.locator(".lit").waitFor();
  await tap("Configuration");
  await select("Runnable period", 50);
  await see("55 ms");
  await tap("Apply configuration");
  await tap("ARXML");
  await tap("└ OS / runnable");
  await see("0.050");
  await tap("Timing");
  await tap("Measure response");
  await see("Δ 55 ms");
  await tap("Fault lab");
  await select("Inject fault", 0);
  await tap("Apply & verify repair");
  await see("Adjust the configuration");
  await select("Lamp channel", 3);
  await tap("Apply & verify repair");
  await see("Repair verified");
  for (const width of [320, 375, 430, 768]) {
    await p.setViewportSize({ width, height: 820 });
    for (const name of [
      "Live trace",
      "Debugger",
      "Configuration",
      "Timing",
      "ARXML",
      "Fault lab",
      "Assessment",
    ]) {
      await tap(name);
      await p.waitForTimeout(80);
      const stats = await f.locator("body").evaluate((el) => ({
        overflow: el.scrollWidth > el.clientWidth + 1,
        small: [...el.querySelectorAll("button,select")]
          .filter(
            (b) =>
              b.offsetWidth > 0 && (b.offsetWidth < 44 || b.offsetHeight < 44),
          )
          .map((b) => b.innerText),
      }));
      assert.deepEqual(
        stats,
        { overflow: false, small: [] },
        width + " " + name + " " + JSON.stringify(stats),
      );
    }
  }
  await tap("Assessment");
  for (const i of [1, 0, 2, 1, 2]) {
    await f.locator(".choice").nth(i).tap();
    await f.locator(".exercise .primary").tap();
  }
  await see("Assessment passed");
  await tap("Beginner");
  await checkMode("Beginner");
  await f.locator(".layer").first().waitFor();
  await tap("Debug");
  await f.locator(".layer").nth(2).tap();
  await tap("Restore DIO_03 & retest");
  await tap("1×");
  await see("Repair verified");
  await tap("Advanced");
  await see("Headlight.c");
  await p.reload();
  await see("Headlight.c");
  await checkMode("Advanced");
  await see("Engineering practice");
  assert.equal(await f.locator(".progress b").innerText(), "100%");
  assert.deepEqual(errors, []);
  console.log(
    "Foundations mode sync, breakpoints, mapping, latency, repair, persistence and mobile tools passed",
  );
} finally {
  await browser.close();
}
