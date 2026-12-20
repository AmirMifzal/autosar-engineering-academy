import assert from "node:assert/strict";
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
  const map = p.locator(".stackMap");
  const tiles = map.locator(".stackTile");
  await tiles.first().waitFor();
  const names = await tiles.evaluateAll((all) =>
    all.map((el) => el.dataset.module),
  );
  if (new Set(names).size !== 114 || names.length !== 114)
    throw Error("Incomplete map");
  for (const [name, expected] of [
    ["CAN", ["CanSM", "CanNm", "CanTp", "CanTSyn"]],
    ["Communication hardware", ["CanIf", "CanTrcv", "TtcanIf", "EthSwt"]],
    ["Communication drivers", ["Can", "Spi"]],
    ["BSW scheduler", ["SchM"]],
    ["Transformers called by the RTE", ["ComXf", "SomeIpXf", "E2EXf"]],
    ["I/O hardware", ["IoHwAb"]],
    ["Complex drivers", ["CDD"]],
    ["Memory hardware", ["MemIf", "Fee", "Ea", "MemAcc"]],
    ["Libraries", ["Crc", "E2E"]],
    ["Headers", ["Std", "MemMap"]],
  ]) {
    await map.getByLabel("Jump to group").selectOption(name);
    const box = map.getByRole("group", { name, exact: true });
    const modules = await box
      .locator(".stackTile")
      .evaluateAll((all) => all.map((el) => el.dataset.module));
    if (
      !(await box.evaluate((el) => document.activeElement === el)) ||
      !expected.every((key) => modules.includes(key))
    )
      throw Error("Missing group or focus: " + name);
  }
  for (const width of [320, 768, 1280, 390]) {
    const mobile = width < 768;
    await p.setViewportSize({ width, height: mobile ? 844 : 800 });
    const layout = await map.evaluate((el) => {
      const rect = (q) => el.querySelector(q).getBoundingClientRect();
      const cdd = rect(".driverRail"),
        bsw = rect(".bswLayers"),
        rail = rect(".resourceRail");
      return {
        side:
          cdd.left >= bsw.right &&
          cdd.height >= bsw.height &&
          rail.left >= cdd.right,
        below: cdd.top >= bsw.bottom && rail.top >= cdd.bottom,
        overflow:
          document.documentElement.scrollWidth > innerWidth ||
          [
            el,
            ...el.querySelectorAll(
              ".stackBand,.stackBox,.driverRail,.railInner,.stackTiles",
            ),
          ].some((x) => x.scrollWidth > x.clientWidth + 1),
        small: [...el.querySelectorAll(".stackTile")].some(
          (btn) => btn.offsetWidth < 44 || btn.offsetHeight < 44,
        ),
        grids: [...el.querySelectorAll(".resourceRail .stackTiles")].map(
          (g) => getComputedStyle(g).gridTemplateColumns.split(" ").length,
        ),
      };
    });
    assert.equal(layout.overflow, false, width + " " + JSON.stringify(layout));
    assert.deepEqual(layout.grids, [3, 3]);
    assert.ok(mobile ? layout.below : layout.side);
    if (width <= 768) assert.ok(!layout.small);
    if (width !== 1280 && width !== 390) continue;
    const preview = mobile
      ? map.getByRole("dialog")
      : map.locator(".railInner .modulePeek");
    const tile = (k) => map.locator('[data-module="' + k + '"]');
    assert.equal(await map.locator(".hardwareZone span").count(), 8);
    assert.equal(await map.locator(".hardwareZone button").count(), 0);
    for (const [tag, count] of [
      ["Legacy", 5],
      ["EXT", 5],
      ["incl. LinTp", 1],
    ])
      assert.equal(
        await map.locator('[data-tag="' + tag + '"]').count(),
        count,
      );
    await tile("LinIf").click();
    await preview.getByText("LIN Interface", { exact: true }).waitFor();
    await preview.getByText("Coordinate LIN schedules and transport").waitFor();
    if (mobile) {
      await p.keyboard.press("Escape");
      await preview.waitFor({ state: "hidden" });
      await tile("Fls").click();
      await preview.getByRole("button", { name: "Close preview" }).click();
    } else {
      const y = await preview.evaluate((el) => el.getBoundingClientRect().top);
      assert.ok(y >= 60 && y < 120, "Preview not sticky " + y);
    }
    await map.getByText("CAN transmit", { exact: true }).click();
    await map.getByText("3 · PduR", { exact: true }).click();
    assert.equal(await tiles.count(), 114);
    assert.equal(await map.locator('[data-trace="match"]').count(), 5);
    assert.equal(await map.locator('[data-trace="dim"]').count(), 109);
    assert.equal(await tile("PduR").getAttribute("aria-current"), "step");
    await tile("PduR").click();
    await preview.getByText("PDU Router", { exact: true }).waitFor();
    await preview
      .getByRole("button", { name: "Open lesson", exact: true })
      .click();
    await p.getByText("PduR · PDU Router", { exact: true }).waitFor();
    await p.getByText("Catalogue", { exact: true }).click();
    await map.locator('[aria-current="step"]').waitFor();
    for (const [name, size] of [
      ["Headlight", 3],
      ["Read DTCs", 6],
      ["MemAcc write", 6],
      ["Flash write", 5],
      ["All modules", 0],
    ]) {
      await map.getByText(name, { exact: true }).click();
      assert.equal(await map.locator('[data-trace="match"]').count(), size);
      assert.ok(
        await map.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
    }
    await p.getByLabel("Software layer").selectOption({ label: "Libraries" });
    assert.equal(await tiles.count(), 9);
    await tile("Crc").click();
    await preview.getByRole("button", { name: "Open lesson" }).waitFor();
    if (mobile)
      await preview.getByRole("button", { name: "Close preview" }).click();
    await p.getByLabel("Software layer").selectOption("");
    const search = p.getByPlaceholder("Search modules, layers or functions");
    await search.fill("Com_SendSignal");
    await tile("Com").waitFor();
    assert.ok((await tiles.count()) < 114);
    await search.fill("");
    await map.getByText("All modules", { exact: true }).click();
  }
  for (const theme of ["light", "dark"]) {
    if (theme === "dark") await p.getByTitle("Toggle theme").click();
    const filter = map.getByText("CAN transmit", { exact: true });
    await filter.click();
    await filter.hover();
    const ratios = await map.evaluate((el) => {
      const ctx = document.createElement("canvas").getContext("2d");
      function lum(color) {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = Array.from(
          ctx.getImageData(0, 0, 1, 1).data,
          (c) => c / 255,
        ).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
        return r * 0.2126 + g * 0.7152 + b * 0.0722;
      }
      return [
        ...el.querySelectorAll(
          ".stackBoundary,.bandName,.chipNote,.stackLegend b,.stackPaths button,.stackSteps button,.stackTile,.peekOpen",
        ),
      ].map((node) => {
        const s = getComputedStyle(node);
        const a = lum(s.color),
          b = lum(s.backgroundColor);
        return [
          node.innerText,
          (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
        ];
      });
    });
    console.log(
      theme,
      "minimum contrast",
      Math.min(...ratios.map((r) => r[1])),
    );
    for (const [name, ratio] of ratios)
      assert.ok(ratio >= 4.5, theme + " " + name + " " + ratio);
  }
  await p.getByTitle("Toggle theme").click();
  await map.getByText("All modules", { exact: true }).click();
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
