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
        "@lasse-engine/lessons": resolve(dir, "packages/lessons/src/index.ts"),
        "@lasse-engine/notebook": resolve(dir, "packages/notebook"),
        "@lasse-engine/player": resolve(dir, "packages/player"),
        "@lasse-engine/workspace": resolve(dir, "packages/workspace/src/index.ts"),
        "@engine": resolve(dir, "packages/studio/src/lessons"),
      },
    },
  },
});
