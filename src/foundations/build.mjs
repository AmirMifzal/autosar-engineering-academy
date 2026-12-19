import { build } from "vite";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

// Compile the isolated exercise in memory using the academy's single-file config.
const result = await build({
  root: fileURLToPath(new URL(".", import.meta.url)),
  configFile: fileURLToPath(new URL("../../vite.config.ts", import.meta.url)),
  build: { write: false },
});
const page = result.output.find((file) => file.fileName === "index.html");
if (!page) throw new Error("Missing Foundations page");
await writeFile(new URL("lab.html", import.meta.url), page.source);
