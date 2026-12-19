import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage({ viewport: { width: 375, height: 810 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(3000);
  await p.goto(new URL("../dist/index.html", import.meta.url).href);
  await p.getByTitle("Toggle sidebar").click();
  await p.locator("aside").getByTitle("Modules").click();
  await p.locator(".level").click();
  const buttons = p.locator("main .module button:first-child");
  const n = await buttons.count();
  const wide = [];
  for (let j = 0; j < n; j++) {
    await buttons.nth(j).evaluate((b) => b.click());
    await p.getByText("Contract simulator", { exact: true }).waitFor();
    if (
      await p.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      )
    )
      wide.push(await p.locator("main h2").first().textContent());
    await p.getByText("Catalogue", { exact: true }).evaluate((x) => x.click());
  }
  if (n !== 114 || wide.length || errors.length)
    throw Error(JSON.stringify({ n, wide, errors }));
  console.log(n, "entries", wide.length, "overflow", wide.slice(0, 10), errors);
} finally {
  await browser.close();
}
