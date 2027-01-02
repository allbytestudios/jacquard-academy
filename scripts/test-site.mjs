// Tries the built site in Microsoft Edge, under the same content security policy as the live one.
// Usage: npm test (after npm run build), or npm test -- "older lessons" for only the tests with that in their name. Screenshots go to the folder in SHOTS, if set.
import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { createRequire, registerHooks } from "node:module";
import { extname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { chromium } from "playwright-core";

// The engine's own files leave out the ".ts" when they import each other.
registerHooks({ resolve: (name, context, next) => next(/^\.[./]*\/[^.]+$/.test(name) && context.parentURL?.endsWith(".ts") ? `${name}.ts` : name, context) });

const policy = /"content-security-policy"\] = \{ value: "([^"]+)"/.exec(await readFile("infra/site.yaml", "utf8"))[1];
const permissions = /"permissions-policy"\] = \{ value: "([^"]+)"/.exec(await readFile("infra/site.yaml", "utf8"))[1];
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".otf": "font/otf", ".json": "application/json", ".txt": "text/plain", ".png": "image/png", ".xml": "application/xml" };
const server = createServer(async (request, response) => {
  const path = new URL(request.url, "http://x").pathname;
  const file = join("dist", path.endsWith("/") ? `${path}index.html` : path);
  const found = await stat(file).then((s) => s.isFile(), () => false);
  response.writeHead(found ? 200 : 404, { "content-type": found ? TYPES[extname(file)] ?? "application/octet-stream" : "text/html", "content-security-policy": policy, "permissions-policy": permissions });
  response.end(await readFile(found ? file : "dist/404.html"));
});
await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ channel: "msedge" });
const { SHOTS } = process.env;
/** Each book's folder, and the lessons in it. The one in course/ itself is 101. */
const inFolder = async (folder) => (await readdir(folder)).filter((name) => name.endsWith(".jnote")).sort();
const books = await Promise.all(["", ...(await readdir("course", { withFileTypes: true })).filter((entry) => entry.isDirectory()).map(({ name }) => `${name}/`)]
  .map(async (folder) => ({ folder, lessons: await inFolder(`course/${folder}`), project: JSON.parse(await readFile(`course/${folder}project.json`, "utf8")) })));

async function open(options = {}) {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 850 }, colorScheme: "light", ...options })).newPage();
  page.setDefaultTimeout(10_000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  // The browser looks for an icon here on a page that only leads to another one.
  page.on("console", (message) => message.type() === "error" && !message.location().url.endsWith("/favicon.ico") && errors.push(`${message.text()} ${message.location().url}`));
  page.on("request", (request) => {
    if (!request.url().startsWith(base) && !/^(data|blob|about):/.test(request.url())) errors.push(`Outside request: ${request.url()}`);
  });
  const shot = (name, fullPage = true) => SHOTS && page.screenshot({ path: join(SHOTS, `${name}.png`), fullPage });
  const go = (path) => page.goto(base + path, { waitUntil: "networkidle" });
  // The studio takes a moment to follow a new window size.
  const fits = (where) => page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth, undefined, { timeout: 3000 })
    .catch(() => assert.fail(`${where} is wider than the screen`));
  return { page, errors, shot, go, fits };
}

/** The chapters of 101: their lessons, which are written if they have a path, and their milestones, which can be played if they have a link. */
const chapters = books[0].project.files.map(({ number, files }) => ({
  id: number.split(".")[1], lessons: files.filter(({ data }) => !data?.milestone), milestone: files.find(({ data }) => data?.milestone),
}));
const written = chapters.flatMap(({ lessons }) => lessons).filter(({ path }) => path);
/** What someone did before, put straight into the browser as the older lessons and the games save it. */
const save = (page, records) => page.evaluate((records) => new Promise((resolve, reject) => {
  const opening = indexedDB.open("jacquard", 1);
  opening.onerror = reject;
  opening.onsuccess = () => {
    const change = opening.result.transaction("records", "readwrite");
    // In an older lesson, "x-change" belonged to the example "x". So the name of an exercise that ends like this needs it twice.
    for (const [id, done] of Object.entries(records)) {
      const tasks = Object.fromEntries(Object.entries(done).map(([name, right]) => [name.replace(/-change$/, "-change-change"), right]));
      change.objectStore("records").put({ tasks, versions: [] }, `topic//${id}`);
    }
    change.oncomplete = () => { opening.result.close(); resolve(); };
  };
}), records);
/** The solution of the first task in a lesson, and the name of its place. */
async function firstTask(file) {
  const source = await readFile(join("course", file), "utf8");
  const start = source.search(/^```test/m);
  return { name: [...source.slice(0, start).matchAll(/\{#([^ }]+)/g)].at(-1)[1], solution: /^```ts solution\r?\n([\s\S]*?)^```/m.exec(source.slice(start))[1] };
}

/** Solves each step of a milestone with its solution, and starts the game. Gives back the part of the page with the game. */
async function build(page, steps) {
  const section = (title) => page.locator("section", { has: page.getByRole("heading", { name: new RegExp(`^${title}`), level: 2 }) }).last();
  for (const [i, { solution }] of steps.entries()) {
    const step = section(`Step ${i + 1}`);
    await step.locator(".cm-content").last().click();
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.insertText(solution);
    await page.keyboard.press("ControlOrMeta+Enter");
    await step.getByRole("heading", { name: /Cleared/ }).waitFor();
  }
  await page.getByTitle("Play with your own program").click();
  return section("Play");
}

/** Builds a milestone, and presses these buttons in turn until the game is over. */
async function buildAndPlay(page, steps, choices) {
  const game = await build(page, steps);
  const over = game.getByText("The game is over.");
  for (let turn = 0; turn < 60 && !(await over.isVisible()); turn++) {
    const choice = game.getByRole("button", { name: choices[turn % choices.length], exact: true });
    if (await choice.isEnabled()) await choice.click();
    await page.waitForTimeout(100);
  }
  assert.ok(await over.isVisible(), "the game must end");
}

const parts = {
  async "every link inside the site works"() {
    const files = (await readdir("dist", { recursive: true })).filter((file) => file.endsWith(".html"));
    for (const file of files) {
      const html = await readFile(join("dist", file), "utf8");
      for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"#]*)/g)) {
        assert.equal((await fetch(base + url)).status, 200, `${file} links to ${url}`);
      }
    }
    assert.equal((await fetch(`${base}/nope/`)).status, 404);
  },
  async "a new visitor sees everything that is written, and nothing is locked"() {
    const { page, errors, shot, go, fits } = await open();
    const nothingHidden = async () => assert.equal(await page.getByText(/🔒|locked until|to continue|preview:|isn’t released/i).filter({ visible: true }).count(), 0, page.url());
    await go("/");
    await page.locator('[data-chapter="3"] h3 a').waitFor();
    await nothingHidden();
    await page.setViewportSize({ width: 375, height: 800 });
    await fits("home");
    await shot("home-phone");
    await page.setViewportSize({ width: 1280, height: 850 });
    // Each chapter links to all that is written, and to nothing that isn't.
    for (const { id, lessons, milestone } of chapters) {
      await go(`/course/${id}/`);
      await nothingHidden();
      await shot(`chapter-${id}`);
      const links = await page.locator(".panel a").evaluateAll((all) => all.map((a) => a.getAttribute("href")));
      assert.deepEqual(links, [...lessons.filter(({ path, link }) => path || link).map(({ id, link }) => link ?? `/book/#${id}`), ...(milestone.link ? [milestone.link] : [])]);
      assert.equal(await page.getByText("Coming soon").count(), lessons.filter(({ path, link }) => !path && !link).length + (milestone.link ? 0 : 1));
      const first = lessons.find(({ path }) => path);
      await page.getByRole("link", { name: `${first.number} ${first.title}` }).click();
      await page.locator("section:visible h1", { hasText: first.title }).waitFor();
      assert.equal(await page.locator('meta[name="robots"]').count(), 0);
    }
    assert.deepEqual(errors, []);
  },
  async "the addresses of the older lessons lead to the same lessons in the book"() {
    const { page, errors, go } = await open();
    const old = (await readdir("dist/lessons")).filter((id) => !chapters.some(({ milestone }) => milestone.id === id));
    assert.ok(old.length >= 19);
    for (const id of old) {
      const lesson = written.find((one) => one.id.toLowerCase() === id);
      assert.match(await readFile(`dist/lessons/${id}/index.html`, "utf8"), new RegExp(`content="0;url=/book/#${lesson.id}"`));
    }
    await go("/lessons/t3/#use");
    await page.waitForURL("**/book/#T3");
    await page.locator("section:visible h1", { hasText: "Enumerations" }).waitFor();
    assert.deepEqual(errors, []);
  },
  async "a lesson runs code and remembers progress"() {
    const { page, errors, shot, go, fits } = await open();
    await go("/");
    await save(page, { "milestone:rock-paper-scissors": { done: true } });
    await page.reload();
    await page.locator('[data-chapter="1"][data-state="completed"]').waitFor();
    await page.locator('[data-chapter="2"] h3 a').click();
    await page.locator("section:visible h1", { hasText: "Strings" }).waitFor();
    assert.equal(await page.title(), "Strings · Jacquard Academy");
    const { path } = written.find(({ id }) => id === "D2");
    const { name, solution } = await firstTask(path);
    await go(`/book/#D2/${name}`);
    await page.locator("section:visible h1", { hasText: "Arrays" }).waitFor();
    const test = page.locator("section:visible .nb-cell", { has: page.locator(".nb-test") }).first();
    const write = async (code) => {
      await test.locator(".cm-content").click();
      await page.keyboard.press("ControlOrMeta+A");
      await page.keyboard.insertText(code);
      await page.keyboard.press("ControlOrMeta+Enter");
    };
    // A program that uses something of the browser is stopped before it runs, with a clear message.
    for (const name of ["fetch", "document", "localStorage"]) {
      await write(`console.log(typeof ${name});`);
      await test.getByText(`${name} isn't available here`).or(test.getByText(`\`${name}\` isn't available here`)).first().waitFor();
    }
    // One that hides what it does gets past that, but the security policy doesn't let it make code from text.
    await write(`const make = (() => 1)["constr" + "uctor"];
try { console.log("got out", make("return typeof fetch")()); } catch (error) { console.log("held back:", error.name); }`);
    await test.getByText("held back: EvalError").first().waitFor();
    await write(solution);
    await test.getByText("It does everything it should").waitFor();
    await shot("lesson", false);
    await page.setViewportSize({ width: 375, height: 800 });
    await fits("lesson");
    await shot("lesson-phone", false);
    await page.setViewportSize({ width: 1280, height: 850 });
    // Out of the book by the first part of the path. The card and the chapter know what was done.
    await page.getByRole("button", { name: "Jacquard Academy" }).click();
    await page.waitForURL(`${base}/`);
    await page.locator('[data-chapter="2"] .where', { hasText: "You are here · 0 of 5 lessons completed" }).waitFor();
    assert.equal(await page.locator('[data-chapter="2"] h3 a').getAttribute("href"), "/book/#D2", "the lesson that was started");
    assert.notEqual(await page.locator('[data-chapter="2"] .bar i').evaluate((bar) => bar.style.width), "0%");
    await shot("home-progress", false);
    await go("/course/2/");
    await page.locator('[data-topic="D2"] .status[data-status="in progress"]', { hasText: /^[1-9]\d?%$/ }).waitFor();
    await shot("chapter", false);
    assert.deepEqual(errors, []);
  },
  async "the first two milestones can be built and played, and lead to the next chapter"() {
    const { page, errors, shot, go } = await open();
    const { dir } = JSON.parse(await readFile("src/engine.json", "utf8"));
    const text = (name) => pathToFileURL(join(dir, `packages/lessons/src/texts/${name}.ts`));
    const { rockPaperScissorsNew } = await import(text("rock-paper-scissors-new"));
    const { guessTheWord } = await import(text("guess-the-word"));
    await go("/");
    await page.locator('[data-chapter="1"] .milestone a').click();
    await page.locator(".jq-page").waitFor();
    assert.equal(await page.title(), "Rock, paper, scissors · Jacquard Academy");
    await buildAndPlay(page, rockPaperScissorsNew.steps, ["rock"]);
    assert.match(await page.locator(".jq-table-stars").allTextContents().then((all) => all.join(" ")), /\*\*\*/, "the winner has a star for each point");
    await shot("played-rock-paper-scissors", false);
    await go("/");
    await page.locator('[data-chapter="1"][data-state="completed"]').waitFor();
    assert.equal(await page.locator("#go").getAttribute("href"), "/book/#D1", "the next chapter is suggested");
    // The page of a game doesn't list the older lessons. Its links to lessons lead to the book.
    await go("/lessons/rock-paper-scissors/");
    await page.locator(".jq-page").waitFor();
    assert.equal(await page.locator(".jq-notebook-side:visible, [aria-label='Files']:visible, [title*='the files']:visible").count(), 0);
    await shot("game-page", false);
    await page.getByRole("button", { name: "Continue to Strings" }).click();
    await page.waitForURL("**/book/#D1");
    await page.locator("section:visible h1", { hasText: "Strings" }).waitFor();
    await go("/lessons/rock-paper-scissors/");
    await page.getByRole("link", { name: "Back to the lessons" }).click();
    await page.locator("section:visible h1").waitFor();
    await go("/lessons/guess-the-word/");
    await buildAndPlay(page, guessTheWord.steps, [..."etaoinshrdlucmfwypvbgkjqxz"]);
    await shot("played-guess-the-word", false);
    assert.deepEqual(errors, []);
  },
  async "Guess the number can be built and played"() {
    const { page, errors, shot, go } = await open();
    const { dir } = JSON.parse(await readFile("src/engine.json", "utf8"));
    const { guessTheNumber } = await import(pathToFileURL(join(dir, "packages/lessons/src/texts/guess-the-number.ts")));
    await go("/lessons/guess-the-number/");
    const game = await build(page, guessTheNumber.steps);
    const input = game.getByLabel("Your guess");
    const says = game.locator(".jq-table-says");
    // Halving what is left always finds the number within its 7 guesses.
    for (let [low, high] = [1, 100]; low <= high;) {
      const guess = Math.floor((low + high) / 2);
      await input.fill(String(guess));
      await input.press("Enter");
      await says.getByText(new RegExp(`^(${guess} is too |The game is over)`)).waitFor();
      const said = await says.textContent();
      if (said.startsWith("The game is over")) break;
      if (said.includes("too low")) low = guess + 1;
      else high = guess - 1;
    }
    assert.match(await says.textContent(), /You won! The number was \d+\./);
    await shot("played-guess-the-number", false);
    assert.deepEqual(errors, []);
  },
  async "only the lessons about types load the type checker"() {
    const all = await Promise.all(written.map(async ({ id, path }) => ({ id, typed: /^types: yes\r?$/m.test(await readFile(`course/${path}`, "utf8")) })));
    assert.ok(all.some(({ typed }) => typed) && all.some(({ typed }) => !typed));
    // It is about 1 MB on its way to the browser. Two pages at a time, each with its own part of the lessons.
    await Promise.all([0, 1].map(async (part) => {
      const { page, errors, go } = await open();
      let loaded = 0;
      page.on("request", (request) => { if (/\/types[.-][^/]*\.js$/.test(request.url())) loaded++; });
      for (const { id, typed } of all.filter((_, i) => i % 2 === part)) {
        loaded = 0;
        await go(`/notebooks/${id.toLowerCase()}/`);
        await page.locator(".nb .cm-content").first().click();
        await page.keyboard.press("ControlOrMeta+Enter");
        for (let wait = 0; wait < (typed ? 50 : 10) && !loaded; wait++) await page.waitForTimeout(100);
        assert.equal(loaded > 0, typed, `${id} ${typed ? "must" : "must not"} load the type checker`);
      }
      assert.deepEqual(errors, []);
    }));
  },
  async "the grid of all classes"() {
    const { page, errors, shot, go, fits } = await open({ viewport: { width: 1500, height: 900 } });
    const matrix = page.locator(".matrix");
    await go("/matrix/");
    await matrix.waitFor();
    // Every class that another one builds on is there.
    const { state, subjects } = await import(pathToFileURL("src/lib/matrix.ts"));
    const classes = Object.assign({}, ...subjects.map(([, , , list]) => list));
    for (const [number, [, , buildsOn]] of Object.entries(classes)) for (const other of buildsOn) assert.ok(classes[other], `${number} builds on ${other}, which isn't there`);
    assert.equal(await matrix.getByRole("button").count(), Object.keys(classes).length);
    const last = matrix.getByRole("button").last();
    await last.click();
    await matrix.getByText("Builds on:").waitFor();
    for (const other of classes[await last.getAttribute("data-class")][2]) await matrix.locator(".about", { hasText: `${other} ${classes[other][0]}` }).waitFor();
    // Each class shows its state.
    assert.deepEqual(await matrix.locator("button.built").evaluateAll((all) => all.map((button) => button.dataset.class).sort()), Object.keys(state).sort());
    for (const width of [1680, 1280, 1000, 375]) {
      await page.setViewportSize({ width, height: 900 });
      await fits(`the matrix at ${width}`);
      await shot(`matrix-${width}`);
      assert.equal(await matrix.locator(".levels").isVisible(), width > 640);
    }
    assert.deepEqual(errors, []);
  },
  async "the first lesson has its first program in view"() {
    const { page, errors, shot, go } = await open();
    await go("/");
    await page.locator("#go", { hasText: "Start the first lesson" }).click();
    await page.locator("section:visible h1", { hasText: "The editor" }).waitFor();
    const { y, height } = await page.locator("section:visible .cm-editor").first().boundingBox();
    assert.ok(y > 0 && y + height < 850, "the first program is in view");
    await shot("lesson-E1", false);
    assert.deepEqual(errors, []);
  },
  async "every notebook file is right: its solutions pass, and its first programs don't"() {
    const { dir } = JSON.parse(await readFile("src/engine.json", "utf8"));
    const files = books.flatMap(({ folder, lessons }) => lessons.map((file) => resolve("course", folder, file)));
    assert.ok(files.length > 0);
    await promisify(execFile)(process.execPath, ["scripts/check-notebooks.mjs", "--books", resolve("course/books.json"), ...files], { cwd: dir });
  },
  async "no program in a lesson or a project uses something that the engine stops"() {
    const { dir } = JSON.parse(await readFile("src/engine.json", "utf8"));
    const { build } = createRequire(resolve(dir, "package.json"))("esbuild");
    const { outputFiles } = await build({
      stdin: { contents: 'export { programsOf, readNotebook } from "./packages/notebook/src/index"; export { compile } from "./packages/studio/src/tools";', resolveDir: resolve(dir) },
      bundle: true, platform: "node", format: "cjs", write: false, logLevel: "error",
    });
    const module = { exports: {} };
    new Function("module", "exports", "require", outputFiles[0].text)(module, module.exports, createRequire(import.meta.url));
    const { compile, programsOf, readNotebook } = module.exports;
    const wrong = [];
    let count = 0;
    // Only what is stopped counts. Some programs have a syntax error on purpose.
    const look = (path, line, code, extra, above) => {
      const result = compile(code, extra, { above });
      count++;
      if (result.stopped) wrong.push(`${path}:${line + (result.line ?? 0)} ${result.error}`);
    };
    for (const folder of ["course", "projects"]) {
      for (const name of await readdir(folder, { recursive: true })) {
        const path = join(folder, name);
        if (path.endsWith(".ts")) look(path, 0, await readFile(path, "utf8"), "loops", []);
        if (!path.endsWith(".jnote")) continue;
        const { notebook } = readNotebook((await readFile(path, "utf8")).replaceAll("\r\n", "\n"));
        for (const { program, above, solutions } of programsOf(notebook)) {
          for (const { code, line } of [program, ...solutions]) look(path, line, code, false, above.map((one) => one.code));
        }
      }
    }
    assert.ok(count > 1000, `only ${count} programs were found`);
    assert.deepEqual(wrong, []);
  },
  async "the notebooks show, run and remember progress"() {
    const { page, errors, shot, go, fits } = await open();
    // The list of new lessons is gone: they are all in their books.
    await go("/notebooks/");
    await page.waitForURL(`${base}/`);
    for (const file of books.flatMap(({ folder, lessons }) => lessons.map((name) => folder + name))) {
      const id = /^id: (.+?)\r?$/m.exec(await readFile(join("course", file), "utf8"))[1];
      await go(`/notebooks/${id.toLowerCase()}/`);
      await page.locator(".nb .nb-cell").first().waitFor();
      assert.equal(await page.locator(".nb-mistakes").count(), 0);
      await shot(`notebook-${id}`, false);
      // The first task: its solution is in a fold after it. Running that completes the task, also after a reload.
      const count = page.locator(".nb-count");
      const before = await count.textContent();
      const { name, solution } = await firstTask(file);
      await go(`/notebooks/${id.toLowerCase()}/#${name}`);
      const test = page.locator(".nb-cell", { has: page.locator(".nb-test") }).first();
      await test.locator(".cm-content").click();
      await page.keyboard.press("ControlOrMeta+A");
      await page.keyboard.insertText(solution);
      await page.keyboard.press("ControlOrMeta+Enter");
      await test.getByText("It does everything it should").waitFor();
      const after = await count.textContent();
      assert.notEqual(after, before);
      await page.reload({ waitUntil: "networkidle" });
      await page.locator(".nb-count", { hasText: after }).waitFor();
      await page.setViewportSize({ width: 375, height: 800 });
      await fits(file);
      await page.setViewportSize({ width: 1280, height: 850 });
    }
    // The chapters and the front page know about it.
    await go("/course/201-1/");
    await page.locator('[data-topic="one-job"] .status', { hasText: "%" }).waitFor();
    await go("/course/4/");
    await page.locator('[data-topic="O1"] .status', { hasText: "%" }).waitFor();
    await go("/");
    await page.locator('[data-chapter="4"] .where', { hasText: "0 of 8 lessons completed" }).waitFor();
    assert.deepEqual(errors, []);
  },
  async "what was done in the older lessons counts in the same lessons of the book"() {
    const { page, errors, go } = await open();
    await go("/");
    const facts = JSON.parse(await page.locator("#notebook-facts").textContent());
    const { dir } = JSON.parse(await readFile("src/engine.json", "utf8"));
    const texts = join(dir, "packages/lessons/src/texts");
    const all = await Promise.all((await readdir(texts)).filter((file) => file.endsWith(".ts")).map((file) => import(pathToFileURL(join(texts, file)))));
    // As if all of each older lesson was done, in each of its versions, with one of the versions of each last problem.
    const old = {}, known = {};
    for (const { id, examples, use, test } of all.flatMap((file) => Object.values(file)).filter((one) => one?.examples && one.test)) {
      for (const task of [...examples, ...use, ...test.map(([first]) => first)]) (old[id] ??= {})[task.id] = true;
      for (const task of [...examples, ...use, ...test.flat()]) (known[id] ??= new Set()).add(task.id);
    }
    assert.ok(Object.keys(old).length >= 19);
    await save(page, old);
    for (const { id, lessons } of chapters) {
      await go(`/course/${id}/`);
      for (const lesson of lessons) if (old[lesson.id]) {
        const status = page.locator(`[data-topic="${lesson.id}"] .status[data-status]`);
        const shown = (await status.textContent()).trim();
        // All that the older lesson had counts. What is new in the book is still to do.
        const { tests } = facts[lesson.id];
        const percent = Math.floor((100 * tests.filter((name) => known[lesson.id].has(name)).length) / tests.length);
        assert.equal(shown, percent === 100 ? "Completed" : `${percent}%`, lesson.id);
      }
    }
    // Inside the book too.
    await go("/book/#Q1");
    const { tests } = facts.Q1;
    await page.locator("section:visible .nb-count", { hasText: `${tests.filter((name) => known.Q1.has(name)).length} of ${tests.length}` }).waitFor();
    assert.deepEqual(errors, []);
  },
  async "tic-tac-toe opens in the studio"() {
    const { page, errors, shot, go } = await open();
    await go("/games/tic-tac-toe/");
    await page.locator("#studio .cm-editor").first().waitFor();
    await page.locator("#studio iframe").first().waitFor({ state: "attached" });
    await page.waitForTimeout(800);
    await shot("studio", false);
    assert.deepEqual(errors, []);
  },
  async "home shows every class and the progress, and leads to the next step"() {
    const { page, errors, shot, go, fits } = await open();
    const button = page.locator("#go");
    const did = async (records) => {
      await save(page, records);
      await page.reload({ waitUntil: "networkidle" });
    };
    const leadsTo = async (text, href) => {
      await page.locator("#go", { hasText: text }).waitFor();
      assert.equal((await button.textContent()).trim(), text);
      assert.match(await button.getAttribute("href"), href);
    };
    await go("/");
    await leadsTo("Start the first lesson", /^\/book\/#E1$/);
    const states = () => page.locator('[data-class="101"] .chapter').evaluateAll((all) => all.map((box) => `${box.dataset.chapter} ${box.dataset.state}`).join(", "));
    const chapter = (number) => page.locator(`[data-chapter="${number}"]`);
    // The chapters after the third are open as soon as course/ has a lesson of theirs.
    const firstOf = (number) => chapters[number - 1].lessons.find(({ path }) => path)?.id;
    const later = [4, 5, 6].map((number) => `${number} ${firstOf(number) ? "open" : "soon"}`).join(", ");
    assert.equal(await states(), `1 current, 2 open, 3 open, ${later}`);
    await chapter(1).getByText("Start here").waitFor();
    // Anywhere in a card leads to its lesson, and anywhere in the milestone to the game, also further on.
    for (const [part, address] of [[".learn", "/book/#D1"], [".milestone", "/lessons/guess-the-word/"]]) {
      const { width, height } = await chapter(2).locator(part).boundingBox();
      await chapter(2).locator(part).click({ position: { x: width - 8, y: height - 8 } });
      await page.waitForURL(base + address);
      await go("/");
    }
    for (const number of [4, 5, 6]) {
      const first = firstOf(number);
      if (first) assert.equal(await chapter(number).getByRole("link").first().getAttribute("href"), `/book/#${first}`);
      else assert.equal(await chapter(number).getByRole("link").count(), 0);
    }
    assert.match(await chapter(1).getByRole("link", { name: "First steps" }).getAttribute("href"), /^\/book\/#E1$/);
    await chapter(2).getByText("Not started").waitFor();
    // A game says that it's coming soon until it can be played.
    for (const { id, milestone } of chapters) assert.equal(await chapter(id).locator('.milestone[data-status="soon"]').count(), milestone.link ? 0 : 1, milestone.title);
    await chapter(5).getByText("track down bugs").waitFor();
    await chapter(6).getByText("Snake").waitFor();
    // The classes after it are stacked, each after those it builds on, and the grid is a page of its own.
    const { order, subjects } = await import(pathToFileURL("src/lib/matrix.ts"));
    const classes = Object.assign({}, ...subjects.map(([, , , list]) => list));
    assert.deepEqual([...order].sort((a, b) => a - b), Object.keys(classes).map(Number), "each class is in the order once");
    for (const [i, number] of order.entries()) for (const before of classes[number][2]) assert.ok(order.indexOf(before) < i, `${number} comes before ${before}`);
    const unbuilt = order.find((number) => number !== 101 && !books.some(({ folder }) => folder === `${number}/`));
    // One stack, each class folded except the first. The colors are the subjects of the grid.
    const boxes = page.locator("section.class");
    assert.deepEqual(await boxes.evaluateAll((all) => all.map((box) => Number(box.dataset.class))), order);
    assert.equal(await page.locator("section.class > details[open]").count(), 1);
    for (const [hue, , , list] of subjects) for (const number of Object.keys(list)) assert.equal(await page.locator(`section[data-class="${number}"]`).evaluate((box) => box.style.getPropertyValue("--h")), String(hue));
    // Only a dotted line tells a class that isn't built from one that is. What is being built next is nobody's business.
    assert.deepEqual(await boxes.evaluateAll((all) => all.filter((box) => getComputedStyle(box).borderTopStyle !== "dotted").map((box) => box.dataset.class)).then((all) => all.sort()), books.map(({ folder }) => folder.slice(0, -1) || "101").sort());
    assert.equal(await page.locator("section.class > details > summary").evaluateAll((all) => all.filter((bar) => getComputedStyle(bar).backgroundColor === "rgba(0, 0, 0, 0)").length), 0);
    assert.equal(await page.getByText(/built next/i).count(), 0);
    await page.getByRole("heading", { name: "201 Object-Oriented Design" }).click();
    await page.locator('[data-chapter="201-1"] h3 a').waitFor();
    await shot("home-201");
    await page.getByRole("heading", { name: "201 Object-Oriented Design" }).click();
    await page.getByRole("heading", { name: `${unbuilt} ${classes[unbuilt][0]}` }).click();
    await page.getByText(classes[unbuilt][1]).waitFor();
    assert.equal(await page.locator(".matrix, .map").count(), 0);
    assert.equal(await page.getByRole("link", { name: "View as a grid" }).getAttribute("href"), "/matrix/");
    // One card below the other, each described in two lines at most. The book folds up, and the way to the matrix is there.
    const tops = await page.locator(".chapter:visible").evaluateAll((all) => all.map((box) => box.getBoundingClientRect().top));
    assert.ok(tops.every((top, i) => i === 0 || top > tops[i - 1]), "the chapters are stacked");
    for (const lines of await page.locator(".what:visible").evaluateAll((all) => all.map((p) => p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight)))) assert.ok(lines < 2.1, `${lines} lines`);
    const book = page.locator("summary", { hasText: "Software Development Fundamentals" });
    await book.click();
    assert.equal(await page.locator(".chapter:visible").count(), 0);
    await book.click();
    assert.equal(await page.locator(".chapter:visible").count(), 6);
    await page.getByRole("link", { name: "industry standards" }).click();
    await page.getByRole("heading", { name: "How every lesson works" }).waitFor();
    assert.equal(new URL(page.url()).hash, "#steps");
    await go("/");
    assert.equal(await page.locator(".tagline:visible").textContent(), "Learn to code the way professionals do.");
    await shot("stack");
    await page.setViewportSize({ width: 375, height: 800 });
    await fits("home");
    await go("/about/");
    await fits("the About page");
    assert.ok(await page.locator(".scroll").evaluate((box) => box.scrollWidth <= box.clientWidth), "the table fits");
    await shot("about-narrow-page");
    await go("/");
    await page.setViewportSize({ width: 1280, height: 850 });
    await page.getByRole("button", { name: "Switch between light and dark" }).click();
    await shot("home-dark-page");
    await go("/about/");
    await page.getByRole("heading", { name: "Learn to code the way professionals do." }).waitFor();
    await page.getByRole("heading", { name: "Big problems, small pieces" }).waitFor();
    assert.equal(await page.getByRole("heading", { level: 1 }).count(), 1);
    await shot("about-page");
    await go("/");
    await did({ E1: { [(await firstTask("E1-the-editor.jnote")).name]: true } });
    await leadsTo("Continue: The editor", /^\/book\/#E1$/);
    // A game that was started comes before the lessons that were skipped.
    await did({ "rock-paper-scissors": { draw: true } });
    await leadsTo("Continue: Rock, paper, scissors", /^\/lessons\/rock-paper-scissors\/$/);
    // Its book is behind the learner now, also with lessons left in it.
    await did({ "milestone:rock-paper-scissors": { done: true } });
    await leadsTo(`Continue: ${written.find(({ id }) => id === "D1").title}`, /^\/book\/#D1$/);
    assert.equal(await states(), `1 completed, 2 current, 3 open, ${later}`);
    await page.getByText("Software Development Fundamentals: 1 of 6 chapters completed").waitFor();
    await chapter(2).getByText("You are here").waitFor();
    assert.equal(await chapter(2).getByRole("link").first().getAttribute("href"), "/book/#D1");
    await chapter(1).getByText("✓ Completed").waitFor();
    await shot("home-progress-page");
    const marks = () => chapter(1).locator('[data-status="completed"]').evaluateAll((all) => all.map((row) => row.textContent.trim()));
    assert.deepEqual(await marks(), ["Milestone Rock, paper, scissors"]);
    assert.equal(await chapter(1).getByRole("link", { name: "Rock, paper, scissors" }).getAttribute("href"), "/lessons/rock-paper-scissors/");
    await did({ "milestone:guess-the-word": { done: true } });
    assert.equal(await states(), `1 completed, 2 completed, 3 current, ${later}`);
    const facts = JSON.parse(await page.locator("#notebook-facts").textContent());
    // Battleship is a notebook in a project, so its tests complete it.
    await did({ "milestone:guess-the-number": { done: true }, battleship: Object.fromEntries(facts.battleship.tests.map((name) => [name, true])) });
    // Chapters 5 and 6 are left. What is written there is suggested, and then nothing.
    await leadsTo(`Continue: ${chapters[4].lessons[0].title}`, new RegExp(`^/book/#${firstOf(5)}$`));
    await did(Object.fromEntries(chapters.flatMap(({ lessons, milestone }) => [...lessons, milestone]).filter(({ id }) => facts[id]).map(({ id }) => [id, Object.fromEntries(facts[id].tests.map((name) => [name, true]))])));
    // Then the next class, which doesn't wait for a game that isn't written, and the one after it.
    const next = books.find(({ folder }) => folder === "201/").project.files.flatMap(({ files }) => files).filter(({ path, link }) => path || link);
    await leadsTo(`Continue: ${next[0].title}`, /^\/book\/201\/#one-job$/);
    assert.equal(await chapter("201-1").getAttribute("data-state"), "current");
    await page.getByText("Object-Oriented Design: 0 of 7 chapters completed").waitFor();
    await did(Object.fromEntries(next.map(({ id }) => [id, Object.fromEntries(facts[id].tests.map((name) => [name, true]))])));
    assert.equal(await chapter("201-1").getAttribute("data-state"), "completed");
    await leadsTo("Continue: Sixty times a second", /^\/book\/208\/apples\/#sixty-times$/);
    const last = books.find(({ folder }) => folder === "208/").project.files.flatMap(({ files }) => files);
    await did(Object.fromEntries(last.map(({ id }) => [id, Object.fromEntries(facts[id].tests.map((name) => [name, true]))])));
    await page.locator("#up-to-date:visible").waitFor();
    assert.ok(!(await button.isVisible()), "nothing that isn't written is suggested");
    assert.deepEqual(errors, []);
  },
  async "every book in its folder has all of its lessons, and is linked"() {
    const { page, errors, go } = await open();
    const home = await readFile("dist/index.html", "utf8");
    const { state } = await import(pathToFileURL("src/lib/matrix.ts"));
    assert.deepEqual(books.map(({ folder }) => folder.slice(0, -1) || "101").sort(), Object.keys(state).sort(), "the open classes are those with a book");
    const ids = [];
    for (const { folder, lessons, project } of books) {
      const files = project.files.flatMap((entry) => entry.files ?? [entry]);
      ids.push(...files.map(({ id }) => id));
      assert.deepEqual(files.flatMap(({ path }) => path ?? []).sort(), lessons, `course/${folder}`);
      const number = folder.slice(0, -1);
      if (folder) for (const { number: full, files } of project.files) {
        const chapter = `${number}-${full.split(".")[1]}`;
        assert.ok(home.includes(`data-chapter="${chapter}"`));
        await go(`/course/${chapter}/`);
        assert.deepEqual(await page.locator(".panel .topics a").evaluateAll((all) => all.map((a) => a.getAttribute("href"))), files.filter(({ data, path, link }) => !data?.milestone && (path || link)).map(({ id, link }) => link ?? `/book/${folder}#${id}`));
      }
      await go(`/book/${folder}`);
      if (lessons.length === 0) {
        // All of its lessons are in projects, so its address leads to its first chapter.
        await page.waitForURL(`**/course/${number}-1/`);
        continue;
      }
      assert.equal(await page.locator('meta[name="robots"]').count(), 0);
      assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), `https://jacquardacademy.com/book/${folder}`);
      await page.getByRole("navigation", { name: "Files" }).getByRole("heading", { name: project.title }).waitFor();
      await page.locator("section:visible h1").waitFor();
    }
    // Progress is saved under the id.
    assert.equal(new Set(ids).size, ids.length, "no id is used by two books");
    assert.deepEqual(errors, []);
  },
  async "the lessons in projects have their files and scenes, and count in their book"() {
    const { page, errors, shot, go, fits } = await open({ viewport: { width: 1500, height: 900 } });
    const { dir } = JSON.parse(await readFile("src/engine.json", "utf8"));
    const list = (await readdir("projects", { recursive: true })).map((path) => path.replaceAll("\\", "/")).filter((path) => path.endsWith("/project/project.json"));
    assert.ok(list.length >= 2);
    await Promise.all(list.map(async (path) => {
      const folder = resolve("projects", path, "../..");
      await promisify(execFile)(process.execPath, ["scripts/check-notebooks.mjs", "--books", resolve("course/books.json"), "--project", join(folder, "project/project.json"), "--finished", join(folder, "finished")], { cwd: dir });
      // Each of its lessons has the same id and title in the book, with a link to it.
      const [number, name] = path.split("/");
      const inBook = books.find((book) => book.folder === (number === "101" ? "" : `${number}/`)).project.files.flatMap(({ files }) => files);
      for (const { id, title, path: file } of JSON.parse(await readFile(join("projects", path), "utf8")).files.filter(({ path }) => path.endsWith(".jnote"))) {
        const entry = inBook.find((one) => one.id === id);
        assert.equal(entry?.title, title, file);
        assert.ok([`/book/${number}/${name}/`, `/book/${number}/${name}/#${id}`].includes(entry.link), entry.link);
      }
    }));
    // From the book to the game, which runs under the site's security policy.
    await go("/book/201/");
    await page.getByRole("navigation", { name: "Files" }).getByRole("button", { name: /The battle/ }).click();
    await page.waitForURL("**/book/201/battle/**");
    await page.locator("section:visible h1", { hasText: "The battle" }).waitFor();
    const run = page.locator("section:visible").getByRole("button", { name: "Run", exact: true }).last();
    await run.click();
    await page.frameLocator("section:visible iframe").locator("canvas").waitFor();
    await page.getByText(/fight · build 1/).waitFor();
    assert.equal(await page.locator("section:visible .ws-mistake").evaluateAll((all) => all.map((one) => one.textContent).join("")), "");
    await page.waitForTimeout(500);
    await shot("project-battle", false);
    // With the finished file, every test passes. The book and the front page know it, and a reload keeps the file.
    await page.getByRole("navigation", { name: "Files" }).getByRole("button", { name: /^rules\.ts/ }).click();
    const rules = page.getByLabel("Code: rules.ts");
    await rules.click();
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.insertText((await readFile("projects/201/battle/finished/rules.ts", "utf8")).replaceAll("\r\n", "\n"));
    await go("/book/201/battle/#battle-rules");
    await page.reload({ waitUntil: "networkidle" });
    await page.locator("section:visible h1", { hasText: "The battle" }).waitFor();
    const tests = page.locator("section:visible .nb-cell", { has: page.locator(".nb-test") });
    for (let i = 0; i < await tests.count(); i++) {
      await tests.nth(i).getByRole("button", { name: /test|check|run/i }).first().click();
      await tests.nth(i).getByText("It does everything it should").waitFor();
    }
    await shot("project-battle-done", false);
    await page.getByRole("button", { name: "Object-Oriented Design" }).click();
    await page.waitForURL("**/book/201/**");
    await go("/");
    await page.locator('[data-chapter="201-1"][data-state="completed"] .milestone[data-status="completed"]').waitFor({ state: "attached" });
    assert.equal(await page.locator('[data-chapter="201-1"] .milestone a').getAttribute("href"), "/book/201/battle/");
    // A lesson further on opens by its address.
    await go("/book/201/larger/#test-tables");
    await page.locator("section:visible h1", { hasText: "Table-driven tests" }).waitFor();
    await shot("project-larger", false);
    // Code and scenes can lie in folders.
    await go("/book/201/outside/#which-objects");
    await page.locator("section:visible h1", { hasText: "Which objects should exist?" }).waitFor();
    await page.locator("section:visible").getByRole("button", { name: "Run", exact: true }).last().click();
    await page.frameLocator("section:visible iframe").locator("canvas").waitFor();
    await page.getByText(/fight · build 1/).waitFor();
    assert.equal(await page.locator("section:visible .ws-mistake").evaluateAll((all) => all.map((one) => one.textContent).join("")), "");
    await page.waitForTimeout(500);
    await shot("project-outside", false);
    await page.setViewportSize({ width: 375, height: 800 });
    await fits("a project on a phone");
    assert.deepEqual(errors, []);
  },
  ...Object.fromEntries([["208/apples", ["fall", "run", "press", "stage"]], ["208/hop", ["jump", "way"]], ["208/fireflies", ["places", "firefly", "directions", "touching", "walls"]], ["208/garden", ["poses", "sounds", "smooth", "camera"], "life"], ["101/battleship", ["ship", "fleet"], "sea"], ["101/tic-tac-toe", ["board", "winning", "turn"]], ["101/snake", ["squares", "snake"]]].map(([name, files, folder = "rules"]) => [`the lessons of ${name} can be solved, count, and complete their chapter`, async () => {
    const [number] = name.split("/"), { project } = books.find((book) => book.folder === (number === "101" ? "" : `${number}/`));
    const { number: full, files: entries } = project.files.find(({ files }) => files.some(({ link }) => link?.startsWith(`/book/${name}/`)));
    const chapter = number === "101" ? full.split(".")[1] : `${number}-${full.split(".")[1]}`;
    const { page, errors, go } = await open({ viewport: { width: 1500, height: 900 } });
    await go(`/book/${name}/`);
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), `https://jacquardacademy.com/book/${name}/`);
    for (const file of files) {
      if (file === files[0]) await page.getByRole("navigation", { name: "Files" }).getByRole("button", { name: new RegExp(`^${folder}`) }).click();
      await page.getByRole("navigation", { name: "Files" }).getByRole("button", { name: new RegExp(`^${file}\\.ts`) }).click();
      await page.getByLabel(`Code: ${folder}/${file}.ts`).click();
      await page.keyboard.press("ControlOrMeta+A");
      await page.keyboard.insertText((await readFile(`projects/${name}/finished/${folder}/${file}.ts`, "utf8")).replaceAll("\r\n", "\n"));
    }
    for (const { id, title } of entries.filter(({ link }) => link?.startsWith(`/book/${name}/`))) {
      await go(`/book/${name}/#${id}`);
      await page.reload({ waitUntil: "networkidle" });
      await page.locator("section:visible h1", { hasText: title }).waitFor();
      const tests = page.locator("section:visible .nb-cell", { has: page.locator(".nb-test") });
      assert.ok(await tests.count() > 0, title);
      for (let i = 0; i < await tests.count(); i++) {
        await tests.nth(i).getByRole("button", { name: /test|check|run/i }).first().click();
        await tests.nth(i).getByText("It does everything it should").waitFor();
      }
    }
    // The name of the class leads back to its book, or to the same chapter if all of its lessons are in projects.
    await page.getByRole("button", { name: project.title }).click();
    await page.waitForURL(({ pathname }) => pathname === (number === "101" ? "/book/" : `/course/${chapter}/`));
    await go("/");
    // The milestone completes a chapter. Another game counts as one of its lessons.
    const lessons = entries.filter(({ data }) => !data?.milestone), own = ({ link }) => link?.startsWith(`/book/${name}/`);
    if (entries.some((entry) => entry.data?.milestone && own(entry))) await page.locator(`[data-chapter="${chapter}"][data-state="completed"] .milestone[data-status="completed"]`).waitFor({ state: "attached" });
    else {
      await page.locator(`[data-chapter="${chapter}"] .where`, { hasText: `${lessons.filter(own).length} of ${lessons.length} lessons completed` }).waitFor({ state: "attached" });
      assert.notEqual(await page.locator(`[data-chapter="${chapter}"]`).getAttribute("data-state"), "completed");
    }
    assert.deepEqual(errors, []);
  }])),
  async "the whole book in one frame, with every lesson opening in a tab"() {
    const { page, errors, shot, go, fits } = await open();
    const files = JSON.parse(await readFile("course/project.json", "utf8")).files.flatMap(({ files }) => files);
    const lessons = files.filter(({ path }) => path);
    const heading = (title) => page.locator("section:visible h1", { hasText: title }).waitFor();
    const front = () => page.locator('[role="tab"][aria-selected="true"]').innerText();
    await go("/book/#T3");
    await heading("Enumerations");
    await shot("book", false);
    for (const { id, title } of lessons) {
      await page.evaluate((id) => { location.hash = id; }, id);
      await heading(title);
    }
    assert.equal(await page.getByRole("tab").count(), lessons.length + (lessons.some(({ id }) => id === "E1") ? 0 : 1));
    // Back goes to the lesson before, and a reload keeps the one in front.
    await page.goBack();
    await heading(lessons.at(-2).title);
    assert.ok((await front()).includes(lessons.at(-2).title));
    await page.reload({ waitUntil: "networkidle" });
    await heading(lessons.at(-2).title);
    // A game leads to its own page, and links to one that exists.
    for (const { link } of files) if (link) assert.equal((await fetch(base + link)).status, 200, link);
    await page.evaluate(() => { location.hash = "Q4"; });
    await heading("Loops");
    await page.getByRole("navigation", { name: "Files" }).getByRole("button", { name: /Rock, paper, scissors/ }).click();
    await page.waitForURL("**/lessons/rock-paper-scissors/");
    await page.setViewportSize({ width: 375, height: 800 });
    await go("/book/");
    await page.locator("section:visible h1").waitFor();
    await fits("the book on a phone");
    await shot("book-phone", false);
    await page.getByRole("button", { name: "Jacquard Academy" }).click();
    await page.waitForURL(`${base}/`);
    assert.deepEqual(errors, []);
  },
  async "search engines get the pages"() {
    const home = await readFile("dist/index.html", "utf8");
    assert.match(await readFile("dist/robots.txt", "utf8"), /^User-agent: \*\nAllow: \/\n\nSitemap: https:/);
    assert.ok(home.includes('rel="canonical"'));
    const map = await fetch(`${base}/sitemap.xml`);
    assert.equal(map.status, 200);
    const addresses = [...(await map.text()).matchAll(/<loc>https:\/\/jacquardacademy\.com([^<]+)/g)].map(([, path]) => path);
    assert.ok(addresses.length > 10);
    for (const path of ["/matrix/", "/book/", "/book/201/", "/book/201/battle/", "/notebooks/one-job/"]) assert.ok(addresses.includes(path), path);
    for (const path of addresses) assert.equal((await fetch(base + path)).status, 200, path);
    assert.match(home, /<title>Jacquard Academy: Free/);
    assert.equal((await fetch(`${base}/art/share.png`)).status, 200);
  },
  async "only totals are counted"() {
    const { page } = await open();
    const context = page.context(), sent = [];
    // The counter only works on the real address, and not for a browser that says it is automatic.
    await context.addInitScript(() => Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false }));
    await context.route("https://jacquardacademy.com/**", async (route) => {
      const { pathname } = new URL(route.request().url());
      if (!pathname.startsWith("/count/")) return route.fulfill({ response: await route.fetch({ url: base + pathname }) });
      sent.push(pathname.slice("/count/".length).split("/"));
      return route.fulfill({ status: 204 });
    });
    const visit = async (path) => { sent.length = 0; await page.goto(`https://jacquardacademy.com${path}`, { waitUntil: "networkidle" }); return sent.flat().sort(); };
    const later = (change) => page.evaluate((change) => localStorage.setItem("academy:counted", JSON.stringify({ ...JSON.parse(localStorage.getItem("academy:counted")), ...change })), change);
    assert.deepEqual(await visit("/"), ["monthly", "new", "visitor"]);
    assert.deepEqual(await visit("/about/"), []);
    await save(page, { "milestone:rock-paper-scissors": { done: true } });
    assert.deepEqual(await visit("/"), ["finished.rock-paper-scissors", "learner", "started.rock-paper-scissors"]);
    assert.deepEqual(await visit("/book/"), []);
    await later({ day: "2000-01-01" });
    assert.deepEqual(await visit("/"), ["visitor"]);
    await later({ day: "2000-01-01", month: "2000-01" });
    assert.deepEqual(await visit("/book/"), ["monthly", "visitor"]);
    // Minutes in a lesson: one for a minute, none for a page that isn't a lesson, and the session goes on in the next lesson.
    await visit("/about/");
    await page.clock.install();
    await visit("/book/#Q4");
    const minutes = async (count) => { sent.length = 0; for (let i = 0; i < count; i++) { await page.mouse.move(50 + i, 50); await page.clock.runFor(60_000); } await page.waitForTimeout(300); return sent.flat(); };
    assert.deepEqual(await minutes(2), ["minute.q4", "session.1", "minute.q4"]);
    await page.evaluate(() => { location.hash = "#Q1"; });
    assert.deepEqual(await minutes(3), ["minute.q1", "minute.q1", "minute.q1", "session.5"]);
    sent.length = 0;
    await page.clock.runFor(20 * 60_000);
    assert.ok(sent.flat().length <= 5, "nobody is there");
    await visit("/about/");
    assert.deepEqual(await minutes(2), []);
    // Someone who asks not to be counted.
    await context.addInitScript(() => Object.defineProperty(Navigator.prototype, "globalPrivacyControl", { get: () => true }));
    // The page before this one may still count while it closes.
    await visit("/about/");
    await later({ day: "2000-01-01" });
    assert.deepEqual(await visit("/"), []);
  },
  async "dark, privacy and not found"() {
    const { page, shot, go } = await open({ colorScheme: "dark" });
    await go("/");
    await shot("home-dark", false);
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "About" }).click();
    await page.getByRole("heading", { name: "Learn to code the way professionals do." }).waitFor();
    await shot("about");
    await go("/privacy/");
    await page.getByRole("heading", { name: "Privacy" }).waitFor();
    await go("/nope/");
    await page.getByRole("heading", { name: "This page doesn’t exist" }).waitFor();
  },
};

// Two at a time: more of them slow down the whole computer, and then pages load too slowly.
const waiting = Object.entries(parts).filter(([name]) => name.includes(process.argv[2] ?? ""));
assert.ok(waiting.length > 0, "no test has that in its name");
let failed = 0;
await Promise.all(Array.from({ length: 2 }, async () => {
  for (let part = waiting.shift(); part; part = waiting.shift()) {
    const [name, run] = part;
    try { await run(); console.log(`ok    ${name}`); } catch (error) { failed++; console.log(`FAIL  ${name}\n${error.stack}`); }
  }
}));
await browser.close();
server.close();
process.exitCode = failed ? 1 : 0;
