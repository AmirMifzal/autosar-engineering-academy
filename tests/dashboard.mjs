import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    hasTouch: true,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(10000);
  const byText = (text) => page.getByText(text, { exact: true }).first();
  const dashboard = () => page.locator("aside").getByTitle("Dashboard").click();
  await page.goto(new URL("../dist/index.html", import.meta.url).href);
  await page.locator(".showcar canvas").waitFor();
  for (const width of [
    320, 360, 375, 390, 535, 600, 740, 741, 767, 768, 920, 921, 990, 1024, 1111,
    1180, 1440, 1920,
  ]) {
    await page.setViewportSize({ width, height: 860 });
    await page.waitForFunction(
      (w) => document.documentElement.clientWidth === w,
      width,
    );
    const view = await page.evaluate(() => {
      const hero = document.querySelector(".dashhero").getBoundingClientRect();
      const rects = [...document.querySelectorAll(".showcar span")].map((el) =>
        el.getBoundingClientRect(),
      );
      return {
        width: hero.width,
        labels: rects.length,
        clear: rects.every(
          (r) =>
            Math.min(
              r.left - hero.left,
              hero.right - r.right,
              r.top - hero.top,
              hero.bottom - r.bottom,
            ) >= 12,
        ),
        separate: rects.every((a, i) =>
          rects.every(
            (b, j) =>
              i === j ||
              a.left > b.right ||
              b.left > a.right ||
              a.top > b.bottom ||
              b.top > a.bottom,
          ),
        ),
        overflow: document.documentElement.scrollWidth > innerWidth,
        clippedButtons: [...document.querySelectorAll("main button")]
          .filter((b) => b.scrollWidth > b.clientWidth + 2)
          .map((b) => b.innerText),
      };
    });
    assert.equal(view.labels, 5);
    assert.ok(
      view.clear && view.separate && !view.overflow,
      JSON.stringify({ width, view }),
    );
    assert.deepEqual(view.clippedButtons, [], String(width));
    if (width === 1920) assert.equal(view.width, 1320);
  }
  await byText("Start Here").waitFor();
  await byText("Start Level 01").click();
  await page.getByTitle("Bookmark", { exact: true }).click();
  await byText("Complete & continue").click();
  await dashboard();
  await byText("Next Up").waitFor();
  await byText("Resume Level 01").click();
  assert.equal(await page.getByLabel("Choose lesson").inputValue(), "1");
  await dashboard();
  await page.locator(".bookmarkList button").first().click();
  assert.equal(await page.getByLabel("Choose lesson").inputValue(), "0");
  await page.getByTitle("Bookmark", { exact: true }).click();
  await dashboard();
  await byText("Browse Modules").click();
  await page.locator(".module").first().waitFor();
  await dashboard();
  for (const name of [
    "CAN monitor",
    "Signal path",
    "Diagnostics",
    "Virtual vehicle",
  ]) {
    await page.locator(".quickGrid").getByText(name, { exact: true }).click();
    await page.getByRole("heading", { name, exact: true, level: 1 }).waitFor();
    await dashboard();
  }
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByTitle("Toggle sidebar").tap();
  await page.locator("aside[aria-modal=true]").waitFor();
  await page.getByLabel("Close menu").tap();
  await page.locator(".courseCards").evaluate((el) => el.scrollBy(240, 0));
  await page.waitForFunction(
    () => document.querySelector(".courseCards").scrollLeft > 0,
  );
  console.log(
    "Dashboard callouts, recommendations, bookmarks, quick launch, drawer and carousel passed",
  );
} finally {
  await browser.close();
}
