import assert from "node:assert/strict";
import { chromium } from "playwright-core";

function luminance(css) {
  const [r, g, b] = css.match(/[0-9]+/g).map((byte) => {
    const c = Number(byte) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

async function checkButton(button, expected) {
  for (const hover of [false, true]) {
    if (hover) await button.hover();
    const [fill, ink] = await button.evaluate((node) => {
      const style = getComputedStyle(node);
      return [style.backgroundColor, style.color];
    });
    if (!hover) assert.equal(fill, expected);
    const [dark, bright] = [fill, ink].map(luminance).sort((a, b) => a - b);
    const ratio = (bright + 0.05) / (dark + 0.05);
    assert.ok(ratio >= 4.5, fill + " and " + ink + " have contrast " + ratio);
    console.log(fill, ink, ratio.toFixed(2));
  }
}

const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 880 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(7500);
  const nav = async (title) => {
    await page.locator("aside").getByTitle(title, { exact: true }).click();
    await page.mouse.move(0, 0);
  };
  const toggle = () => page.getByTitle("Toggle theme").click();
  await page.goto(new URL("../dist/index.html", import.meta.url).href);
  for (const night of [false, true]) {
    if (night) {
      await toggle();
      await page.reload();
    }
    await page.locator(".intro").waitFor();
    assert.equal(
      await page
        .locator(".academy")
        .evaluate((el) => getComputedStyle(el).colorScheme),
      night ? "dark" : "light",
    );
    await checkButton(
      page.locator(".intro .primary"),
      night ? "rgb(240, 68, 78)" : "rgb(230, 30, 42)",
    );
    await nav("Virtual vehicle");
    await checkButton(
      page.getByRole("button", { name: "Start engine" }),
      night ? "rgb(46, 204, 113)" : "rgb(0, 135, 62)",
    );
    await nav("Dashboard");
  }
  await nav("Foundations");
  const exercise = page.frameLocator("iframe");
  await exercise.getByText("Quiz", { exact: true }).click();
  await toggle();
  await exercise.locator("html.light .choice").first().waitFor();
  await toggle();
  await exercise.locator("html:not(.light) .choice").first().waitFor();

  async function checkError(input, bad, good) {
    await input.fill(bad);
    assert.equal(await input.getAttribute("aria-invalid"), "true");
    const id = await input.getAttribute("aria-describedby");
    const error = page.locator("#" + id + "[role=alert]");
    assert.ok(await error.locator("svg").isVisible());
    assert.match(await error.innerText(), /Error/);
    await input.fill(good);
    assert.equal(await input.getAttribute("aria-invalid"), "false");
    assert.equal(await error.count(), 0);
  }
  await nav("Virtual vehicle");
  await checkError(page.getByLabel("Engine CAN ID"), "800", "123");
  await nav("Bench labs");
  await checkError(page.getByLabel("Hex payload"), "F", "FF");
  await page.getByText("E2E protection", { exact: true }).click();
  await checkError(page.getByLabel("Next counter"), "15", "0");
  await page.getByText("NvM storage", { exact: true }).click();
  await checkError(page.getByLabel("RAM 0"), "256", "255");
  await nav("Configuration");
  await checkError(page.locator(".param input").first(), "510", "250");
  await nav("CAN monitor");
  await checkError(
    page.getByLabel("Payload", { exact: true }),
    "01",
    "01 02 03 04 05 06 07 08",
  );
  await nav("Diagnostics");
  await checkError(page.getByLabel("UDS request"), "zz", "10 03");
  await nav("E2E integration");
  assert.ok(await page.getByText("Standard reference points").isVisible());
} finally {
  await browser.close();
}
