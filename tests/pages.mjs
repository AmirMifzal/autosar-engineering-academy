import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import site from "../src/site.json" with { type: "json" };
const server = createServer(async (req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  const file = path.slice(site.base.length) || "index.html";
  try {
    if (!path.startsWith(site.base) || !/^[-.\w]+$/.test(file)) throw Error();
    const data = await readFile(new URL("../dist/" + file, import.meta.url));
    res.writeHead(200, {
      "Content-Type": file.endsWith("html")
        ? "text/html"
        : file.endsWith("js")
          ? "text/javascript"
          : file.endsWith("png")
            ? "image/png"
            : "application/manifest+json",
    });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const url =
  process.env.PAGES_TEST_URL ||
  "http://127.0.0.1:" + server.address().port + site.base;
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
  });
  p.setDefaultTimeout(16000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(url);
  const manifest = await p.evaluate(async () =>
    (await fetch(document.querySelector("link[rel=manifest]").href)).json(),
  );
  assert.equal(manifest.scope, site.base);
  assert.equal(manifest.start_url, site.base);
  assert.equal(manifest.theme_color, "#00873E");
  assert.deepEqual(
    await p.evaluate(
      async (icons) =>
        Promise.all(
          icons.map(async (icon) => {
            const i = new Image();
            i.src = icon.src;
            await i.decode();
            return i.width + "x" + i.height;
          }),
        ),
      manifest.icons,
    ),
    ["192x192", "512x512"],
  );
  await p.waitForFunction(() => navigator.serviceWorker.controller);
  assert.equal(
    await p.evaluate(async () => (await navigator.serviceWorker.ready).scope),
    url,
  );
  async function recover(selector) {
    const c = p.locator(selector + ".webglReady canvas");
    await c.waitFor();
    assert.ok(
      await c.evaluate(
        (el) =>
          el.width <= Math.ceil(el.clientWidth * 1.5) &&
          getComputedStyle(el).touchAction === "none",
      ),
    );
    await c.evaluate((el) => {
      window.lose = el.getContext("webgl2").getExtension("WEBGL_lose_context");
      window.lose.loseContext();
    });
    await p.locator(selector + ":not(.webglReady)").waitFor();
    await p.waitForTimeout(350);
    await p.evaluate(() => window.lose.restoreContext());
    await c.waitFor();
  }
  await recover(".preview-dashboard");
  await p.context().setOffline(true);
  await p.reload();
  await p.locator(".preview-dashboard.webglReady").waitFor();
  await p.getByRole("button", { name: "Launch simulator" }).click();
  await recover(".netViewport");
  await p.goto(url + "network.html");
  await p.locator(".netViewport.webglReady").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "PWA scope, icons, offline launches and WebGL restoration passed",
    url,
  );
} finally {
  await browser.close();
  server.close();
}
