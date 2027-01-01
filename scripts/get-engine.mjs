// Gets Lasse Engine, builds its studio into public/engine/<commit>/ and tells the site where the lessons are.
// The commit is in the path, so browsers can keep those files forever.
// Usage: npm run engine                          the commit in ENGINE_COMMIT
//        npm run engine -- --test                also run the engine's own checks (needs Microsoft Edge)
//        npm run engine -- --test --part 2/4     only the second quarter of those checks
//        npm run engine -- --preview <folder>    a copy of a local engine folder. For looking only: never published
import { execFileSync, execSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";

// These checks fail on GitHub's machines, which have no graphics card, but pass on a computer with one. For this commit
// of the engine only, they warn and don't stop a deploy. Any other commit must pass every check.
const ONLY_WARN = { commit: "3cb3b6cd2646d3fbe9e9f1f5e2294e19d736dcc5", checks: ["changesAGame", "triesScenesInANotebook"] };
const REPO = "https://github.com/allbytestudios/lasse-engine.git";
const flag = process.argv.indexOf("--preview");
const preview = flag > 0 ? resolve(process.argv[flag + 1]) : undefined;
const dir = preview ? ".engine-preview" : ".engine";
const commit = preview ? "preview" : readFileSync("ENGINE_COMMIT", "utf8").trim();
const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trim();
const npm = (command) => execSync(`npm ${command}`, { cwd: dir, stdio: "inherit" });

if (preview) {
  if (process.env.CI) throw new Error("A preview is for a local computer only");
  // Keeps the installed packages, so that a refresh is quick. The folder it copies from is only read.
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) if (name !== "node_modules") rmSync(`${dir}/${name}`, { recursive: true, force: true });
  cpSync(preview, dir, { recursive: true, filter: (path) => !["node_modules", "dist"].includes(basename(path)) });
} else {
  if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error("ENGINE_COMMIT must hold one full commit SHA");
  if (!existsSync(dir)) git("clone", "--quiet", "--no-checkout", REPO, dir);
  git("-C", dir, "remote", "set-url", "origin", REPO);
  git("-C", dir, "fetch", "--quiet", "--prune", "origin");
  try {
    git("-C", dir, "merge-base", "--is-ancestor", commit, "origin/main");
  } catch {
    throw new Error(`${commit} is not on the engine's main branch. Push it there first.`);
  }
  git("-C", dir, "checkout", "--quiet", "--force", "--detach", commit);
}
if (!existsSync(`${dir}/packages/lessons/src/index.ts`)) throw new Error(`The engine at ${commit} has no lessons yet.`);

npm(`${preview ? "install --prefer-offline" : "ci"} --no-audit --no-fund`);
if (process.argv.includes("--test")) {
  // "--part 2/4" runs every fourth browser check, from the second on, so that several machines can share them.
  const [, part, of] = /^([1-9]\d*)\/([1-9]\d*)$/.exec(process.argv.includes("--part") ? process.argv[process.argv.indexOf("--part") + 1] : "1/1")?.map(Number) ?? [];
  if (!part || part > of) throw new Error('"--part" needs a number like 2/4');
  if (part === 1) {
    npm("run typecheck");
    npm("test");
  }
  npm("run build");
  npm("run build:studio");
  // The browser checks run one at a time, each in a new browser. GitHub's machines draw games without a graphics card,
  // and several at once are too slow there.
  const parts = /const parts = \[([^\]]+)\]/.exec(readFileSync(`${dir}/scripts/e2e.mjs`, "utf8"))?.[1].split(",").map((name) => name.trim()).filter(Boolean);
  if (!parts?.length) throw new Error("Can't find the names of the engine's browser checks");
  // Some depend on timing, so a failed one may try twice more. It must still pass completely.
  const failed = parts.filter((_, i) => i % of === part - 1).filter((name) => {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        execFileSync("node", ["scripts/e2e.mjs", name], { cwd: dir, stdio: "inherit", timeout: 180_000 });
        if (attempt > 1) console.log(`::warning::${name} passed only on attempt ${attempt}`);
        return false;
      } catch { /* the check has printed why */ }
    }
    if (commit !== ONLY_WARN.commit || !ONLY_WARN.checks.includes(name)) return true;
    console.log(`::warning::${name} failed 3 times. It doesn't stop the deploy for this commit of the engine`);
    return false;
  });
  if (failed.length > 0) throw new Error(`Failed browser checks of the engine: ${failed.join(", ")}`);
}
npm("run build:studio");

const version = JSON.parse(readFileSync(`${dir}/dist/studio/version.json`, "utf8"));
if (!preview && (version.commit !== commit || version.uncommittedChanges !== false)) {
  throw new Error(`The studio was not built from exactly ${commit}: ${JSON.stringify(version)}`);
}
rmSync("public/engine", { recursive: true, force: true });
cpSync(`${dir}/dist/studio`, `public/engine/${commit}`, { recursive: true });
writeFileSync("src/engine.json", `${JSON.stringify({ commit, dir })}\n`);
console.log(`Engine ready: ${commit}`);
