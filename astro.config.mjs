import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "astro/config";

if (!existsSync("src/engine.json")) throw new Error("Run `npm run engine` first: it fetches the lessons and the studio.");
const { dir } = JSON.parse(readFileSync("src/engine.json", "utf8"));

export default defineConfig({
  site: "https://jacquardacademy.com",
  trailingSlash: "always",
  vite: {
    resolve: {
      alias: {
        "@jacquard-engine/lessons": resolve(dir, "packages/lessons/src/index.ts"),
        "@jacquard-engine/notebook": resolve(dir, "packages/notebook"),
        "@engine": resolve(dir, "packages/studio/src/lessons"),
      },
    },
  },
});
