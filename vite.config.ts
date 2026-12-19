import site from "./src/site.json";
import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
import { viteSingleFile } from "vite-plugin-singlefile";
export default defineConfig({
  plugins: [
    tailwind(),
    viteSingleFile({ overrideConfig: { base: site.base } }),
  ],
  esbuild: { jsx: "automatic" },
});
