import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import site from "./site.json" with { type: "json" };
const { base } = site;
const icons = [192, 512].map((n) => ({
  src: base + "icon-" + n + ".png",
  sizes: n + "x" + n,
  type: "image/png",
  purpose: "any",
}));
await writeFile(
  "dist/manifest.webmanifest",
  JSON.stringify(
    {
      name: "AUTOSAR Engineering Academy",
      short_name: "AUTOSAR",
      description:
        "Interactive Classic Platform lessons and vehicle networking labs",
      id: base,
      start_url: base,
      scope: base,
      display: "standalone",
      theme_color: "#00873E",
      background_color: "#F8F9FA",
      icons,
    },
    null,
    2,
  ),
);
const files = [
  "index.html",
  "network.html",
  "manifest.webmanifest",
  "icon-180.png",
  "icon-192.png",
  "icon-512.png",
];
const template = await readFile("src/sw.js", "utf8");
const hash = createHash("sha256").update(template);
for (const file of files) hash.update(await readFile("dist/" + file));
await writeFile(
  "dist/sw.js",
  template
    .replace("__VERSION__", hash.digest("hex").slice(0, 16))
    .replace("__ASSETS__", JSON.stringify(files)),
);
await writeFile("dist/.nojekyll", "");
