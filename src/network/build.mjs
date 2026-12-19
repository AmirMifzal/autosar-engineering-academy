import { build } from "vite";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";

// Use a separate root and keep the academy build intact.
const bundle = await build({
  root: fileURLToPath(new URL(".", import.meta.url)),
  configFile: fileURLToPath(new URL("../../vite.config.ts", import.meta.url)),
  build: { write: false },
});
const page = bundle.output.find((f) => f.fileName === "index.html");
if (!page) throw new Error("The network module did not compile");
await writeFile(
  new URL("../../dist/network.html", import.meta.url),
  page.source,
);
