// Tries the built site in Microsoft Edge, under the same content security policy as the live one.
// Usage: npm test (after npm run build). Screenshots go to the folder in SHOTS, if set.
import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { chromium } from "playwright-core";

const policy = /"content-security-policy"\] = \{ value: "([^"]+)"/.exec(await readFile("infra/site.yaml", "utf8"))[1];
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".otf": "font/otf", ".json": "application/json", ".txt": "text/plain", ".png": "image/png", ".xml": "application/xml" };
const server = createServer(async (request, response) => {
  const path = new URL(request.url, "http://x").pathname;
  const file = join("dist", path.endsWith("/") ? `${path}index.html` : path);
  const found = await stat(file).then((s) => s.isFile(), () => false);
  response.writeHead(found ? 200 : 404, { "content-type": found ? TYPES[extname(file)] ?? "application/octet-stream" : "text/html", "content-security-policy": policy });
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
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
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
    const { dir } = JSON.parse(await readFile("src/engine.json", "utf8"));
    const { draftIds } = await import(pathToFileURL(join(dir, "packages/lessons/src/drafts.ts")));
    const { programming101 } = await import(pathToFileURL(join(dir, "packages/lessons/src/course.ts")));
    const nothingHidden = async () => assert.equal(await page.getByText(/🔒|locked until|to continue|preview:|isn’t released/i).filter({ visible: true }).count(), 0, page.url());
    const pathOf = (id) => `/lessons/${id.toLowerCase()}/`;
    const chapterOf = (id) => programming101.chapters.find((chapter) => [...chapter.chapters.flatMap(({ topics }) => topics), chapter.milestone].some((topic) => topic.id === id)).id;
    await go("/");
    await page.locator('[data-chapter="3"] h3 a').waitFor();
    await nothingHidden();
    await page.setViewportSize({ width: 375, height: 800 });
    await fits("home");
    await shot("home-phone");
    await page.setViewportSize({ width: 1280, height: 850 });
    // Also what the engine still lists as a draft.
    for (const id of draftIds) {
      await go(`/course/${chapterOf(id)}/`);
      await nothingHidden();
      await shot(`chapter-${chapterOf(id)}`);
      await page.locator(`a[href="${pathOf(id)}"]`).click();
      await page.locator(".jq-page").waitFor();
      assert.equal(await page.locator('meta[name="robots"]').count(), 0);
      await shot(`lesson-${id}`, false);
    }
    await page.setViewportSize({ width: 375, height: 800 });
    await fits("a lesson");
    assert.deepEqual(errors, []);
  },
  async "a lesson runs code and remembers progress"() {
    const { page, errors, shot, go, fits } = await open();
    const task = (title) => page.locator("section", { has: page.getByRole("heading", { name: new RegExp(`^${title}`), level: 3 }) }).last();
    const says = (box, text) => box.getByText(text).first().waitFor();
    const runButton = page.getByRole("toolbar").getByRole("button", { name: "Run", exact: true });
    const run = () => runButton.click();
    // While one program runs, the notebook doesn't start another.
    const idle = async () => { while (await runButton.isDisabled()) await page.waitForTimeout(50); };
    const write = async (box, code) => {
      await idle();
      await box.locator(".cm-content").last().click();
      await page.keyboard.press("ControlOrMeta+A");
      await page.keyboard.insertText(code);
    };
    await go("/");
    // As if the first milestone was completed.
    await page.evaluate(() => new Promise((resolve, reject) => {
      const opening = indexedDB.open("jacquard", 1);
      opening.onerror = reject;
      opening.onsuccess = () => {
        const change = opening.result.transaction("records", "readwrite");
        change.objectStore("records").put({ tasks: { done: true } }, "topic//milestone:rock-paper-scissors");
        change.oncomplete = () => { opening.result.close(); resolve(); };
      };
    }));
    await page.reload();
    await page.locator('[data-chapter="1"][data-state="completed"]').waitFor();
    await page.locator('[data-chapter="2"] h3 a').click();
    await page.locator(".jq-page").waitFor();
    assert.equal(await page.title(), "Strings · Jacquard Academy");
    await go("/lessons/d2/");
    await page.locator(".jq-page").waitFor();
    assert.equal(await page.title(), "Arrays · Jacquard Academy");
    await shot("lesson", false);

    // The program runs under the site's security policy, and can't reach the page.
    const total = task("Add them up");
    await write(total, "console.log(typeof document, typeof localStorage, self.origin);");
    await run();
    await says(total, "undefined undefined null");

    // Predictions may be written loosely. Then the program is changed, and checked.
    const queue = task("Changing an array");
    await queue.locator("textarea").fill("Dev, Ben, Cleo");
    await idle();
    await page.keyboard.press("ControlOrMeta+Enter");
    await says(queue, "Right.");
    assert.equal(await queue.locator("textarea").inputValue(), '["Dev", "Ben", "Cleo"]');

    // By keyboard alone: write, run and go on to the next cell.
    await write(total, "const prices = [4, 10, 6];\nlet total = 0;\nfor (const price of prices) total = total + price;\nconsole.log(total);");
    await page.keyboard.press("Shift+Enter");
    await says(total, "Right.");
    await total.getByRole("heading", { name: /Cleared/ }).waitFor();
    await page.getByText("Saved in this browser").waitFor();
    await page.reload();
    await total.getByText("total + price").waitFor();

    // Back to the front page by the breadcrumb. The card leads to a step, and that step must be in view.
    await page.getByRole("button", { name: "Jacquard Academy", exact: true }).click();
    await page.waitForURL(`${base}/`);
    const href = await page.locator('[data-chapter="2"] h3 a').getAttribute("href");
    assert.match(href, /^\/lessons\/d2\//);
    await go("/lessons/d2/#use");
    await page.waitForFunction(() => {
      const heading = [...document.querySelectorAll(".jq-page h2")].find((h2) => h2.textContent.trim().startsWith("Development"));
      const { top } = heading?.getBoundingClientRect() ?? { top: -1 };
      return top >= 0 && top < 300;
    });

    // Passing the last step completes the lesson, which must show on its card.
    const { dir } = JSON.parse(await readFile("src/engine.json", "utf8"));
    const { lists } = await import(pathToFileURL(join(dir, "packages/lessons/src/texts/d2-lists.ts")));
    for (const [i, [item]] of lists.test.entries()) {
      const box = task(`Problem ${i + 1}`);
      if (item.kind === "choice") await box.locator(".jq-option").nth(item.options.findIndex(({ best }) => best)).click();
      else if (item.kind === "write") { await write(box, item.solution); await run(); }
      else { await box.locator("textarea").fill(item.output.join(" ")); await run(); }
      await says(box, "Right.");
    }
    await page.getByText("Arrays is complete!").waitFor();
    const [folder] = /\d+%/.exec(await page.locator(".jq-folder", { hasText: "Lessons" }).textContent());
    assert.notEqual(folder, "0%");
    await page.setViewportSize({ width: 375, height: 800 });
    await fits("lesson");
    await shot("lesson-phone", false);
    await go("/");
    // The card and the notebook's folder must show the same number.
    await page.locator('[data-chapter="2"] .where', { hasText: "You are here · 1 of 5 lessons completed" }).waitFor();
    assert.equal(await page.locator('[data-chapter="2"] .bar i').evaluate((bar) => bar.style.width), folder);
    await shot("home-progress", false);
    await go("/course/2/");
    await page.locator('.status[data-status="completed"]').waitFor();
    await shot("book", false);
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
    assert.match(await page.locator("#go").getAttribute("href"), /^\/lessons\/d1\//, "the next chapter is suggested");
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
    const { dir } = JSON.parse(await readFile("src/engine.json", "utf8"));
    const texts = join(dir, "packages/lessons/src/texts");
    const all = [];
    for (const file of await readdir(texts)) {
      const text = await readFile(join(texts, file), "utf8");
      const id = /^  id: "([^"]+)",$/m.exec(text)?.[1];
      if (id && !all.some((one) => one.id === id)) all.push({ id, typed: /^  typed: true,$/m.test(text) });
    }
    assert.ok(all.some(({ typed }) => typed) && all.some(({ typed }) => !typed));
    // It is about 1 MB on its way to the browser. A few pages at a time, each with its own part of the lessons.
    await Promise.all([0, 1, 2].map(async (part) => {
      const { page, errors, go } = await open();
      let loaded = 0;
      page.on("request", (request) => { if (/\/types[.-][^/]*\.js$/.test(request.url())) loaded++; });
      for (const { id, typed } of all.filter((_, i) => i % 3 === part)) {
        loaded = 0;
        await go(`/lessons/${id.toLowerCase()}/`);
        await page.locator(".jq-page .cm-content").first().click();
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
  async "the first lesson is the newest version"() {
    const { page, errors, shot, go } = await open();
    await go("/lessons/e1/");
    await page.locator(".jq-page").getByText("Now make it yours.").waitFor();
    const { y, height } = await page.locator(".jq-page .cm-editor").first().boundingBox();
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
  async "the notebooks show, run and remember progress"() {
    const { page, errors, shot, go, fits } = await open();
    await go("/course/4/");
    await page.getByRole("link", { name: "Interfaces" }).click();
    await page.locator(".nb h1", { hasText: "Interfaces" }).waitFor();
    await go("/notebooks/");
    await shot("notebooks");
    for (const file of books.flatMap(({ folder, lessons }) => lessons.map((name) => folder + name))) {
      const id = /^id: (.+?)\r?$/m.exec(await readFile(join("course", file), "utf8"))[1];
      await go(`/notebooks/${id.toLowerCase()}/`);
      await page.locator(".nb .nb-cell").first().waitFor();
      assert.equal(await page.locator(".nb-mistakes").count(), 0);
      await shot(`notebook-${id}`, false);
      // The first task: its solution is in a fold after it. Running that completes the task, also after a reload.
      const count = page.locator(".nb-count");
      const before = await count.textContent();
      const source = await readFile(join("course", file), "utf8");
      const start = source.search(/^```test/m);
      const name = [...source.slice(0, start).matchAll(/\{#([^ }]+)/g)].at(-1)[1];
      const solution = /^```ts solution\r?\n([\s\S]*?)^```/m.exec(source.slice(start))[1];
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
    // The list, the chapter and the front page know about it.
    await go("/notebooks/");
    assert.equal(await page.locator("[data-topic] .status", { hasText: "Not started" }).count(), 0);
    await go("/course/4/");
    await page.locator('[data-topic="O1"] .status', { hasText: "%" }).waitFor();
    await go("/");
    await page.locator('[data-chapter="4"] .where', { hasText: "0 of 8 lessons completed" }).waitFor();
    assert.deepEqual(errors, []);
  },
  async "what was done in an older lesson counts in its notebook"() {
    const { page, errors, go } = await open();
    await go("/lessons/q1/");
    await page.locator(".jq-page").waitFor();
    const { dir } = JSON.parse(await readFile("src/engine.json", "utf8"));
    const { variables } = await import(pathToFileURL(join(dir, "packages/lessons/src/texts/q1-variables.ts")));
    // As if all of the older lesson was done, with one of the versions of each last problem.
    const tasks = Object.fromEntries([...variables.examples, ...variables.use, ...variables.test.map(([first]) => first)].map(({ id }) => [id, true]));
    await page.evaluate((tasks) => new Promise((resolve, reject) => {
      const opening = indexedDB.open("jacquard", 1);
      opening.onerror = reject;
      opening.onsuccess = () => {
        const change = opening.result.transaction("records", "readwrite");
        change.objectStore("records").put({ tasks, versions: [] }, "topic//Q1");
        change.oncomplete = () => { opening.result.close(); resolve(); };
      };
    }), tasks);
    await go("/notebooks/q1/");
    const [, passed, total] = /(\d+) of (\d+)/.exec(await page.locator(".nb-count").textContent());
    assert.ok(Number(passed) >= Number(total) - 1, `${passed} of ${total}: only what is new may be left`);
    await go("/notebooks/");
    const label = passed === total ? "Completed" : `${Math.floor((100 * passed) / total)}%`;
    await page.locator('[data-topic="Q1"] .status', { hasText: label }).waitFor();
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
    // Saves progress directly, as if lessons and games had been done.
    const save = async (records) => {
      await page.evaluate((records) => new Promise((resolve, reject) => {
        const opening = indexedDB.open("jacquard", 1);
        opening.onerror = reject;
        opening.onsuccess = () => {
          const change = opening.result.transaction("records", "readwrite");
          for (const [id, tasks] of Object.entries(records)) change.objectStore("records").put({ tasks, versions: [] }, `topic//${id}`);
          change.oncomplete = () => { opening.result.close(); resolve(); };
        };
      }), records);
      await page.reload({ waitUntil: "networkidle" });
    };
    const leadsTo = async (text, href) => {
      await page.locator("#go", { hasText: text }).waitFor();
      assert.equal((await button.textContent()).trim(), text);
      assert.match(await button.getAttribute("href"), href);
    };
    await go("/");
    await leadsTo("Start the first lesson", /^\/lessons\/e1\/$/);
    const states = () => page.locator(".chapter").evaluateAll((all) => all.map((box) => `${box.dataset.chapter} ${box.dataset.state}`).join(", "));
    const chapter = (number) => page.locator(`[data-chapter="${number}"]`);
    // The chapters after the third are open as soon as course/ has a lesson of theirs.
    const { dir } = JSON.parse(await readFile("src/engine.json", "utf8"));
    const { programming101, topicsOf } = await import(pathToFileURL(join(dir, "packages/lessons/src/course.ts")));
    const inCourse = (await readdir("course")).filter((file) => file.endsWith(".jnote")).map((file) => file.split("-")[0]);
    const firstOf = (number) => topicsOf(programming101.chapters[number - 1]).find(({ id }) => inCourse.includes(id))?.id;
    const later = [4, 5, 6].map((number) => `${number} ${firstOf(number) ? "open" : "soon"}`).join(", ");
    assert.equal(await states(), `1 current, 2 open, 3 open, ${later}`);
    await chapter(1).getByText("Start here").waitFor();
    // Anywhere in a card leads to its lesson, and anywhere in the milestone to the game, also further on.
    for (const [part, address] of [[".learn", "/lessons/d1/"], [".milestone", "/lessons/guess-the-word/"]]) {
      const { width, height } = await chapter(2).locator(part).boundingBox();
      await chapter(2).locator(part).click({ position: { x: width - 8, y: height - 8 } });
      await page.waitForURL(base + address);
      await go("/");
    }
    for (const number of [4, 5, 6]) {
      const first = firstOf(number);
      if (first) assert.equal(await chapter(number).getByRole("link").first().getAttribute("href"), `/notebooks/${first.toLowerCase()}/`);
      else assert.equal(await chapter(number).getByRole("link").count(), 0);
    }
    assert.match(await chapter(1).getByRole("link", { name: "First steps" }).getAttribute("href"), /^\/lessons\/e1\//);
    await chapter(2).getByText("Not started").waitFor();
    await chapter(4).getByText("Coming soon").first().waitFor();
    await chapter(5).getByText("track down bugs").waitFor();
    await chapter(6).getByText("Snake").waitFor();
    // The classes after it are stacked, each after those it builds on, and the grid is a page of its own.
    const { order, subjects } = await import(pathToFileURL("src/lib/matrix.ts"));
    const classes = Object.assign({}, ...subjects.map(([, , , list]) => list));
    assert.deepEqual([...order].sort((a, b) => a - b), Object.keys(classes).map(Number), "each class is in the order once");
    for (const [i, number] of order.entries()) for (const before of classes[number][2]) assert.ok(order.indexOf(before) < i, `${number} comes before ${before}`);
    // One stack, each class folded except the first. The colors are the subjects of the grid.
    const boxes = page.locator("section.class");
    assert.deepEqual(await boxes.evaluateAll((all) => all.map((box) => Number(box.dataset.class))), order);
    assert.equal(await page.locator("section.class > details[open]").count(), 1);
    for (const [hue, , , list] of subjects) for (const number of Object.keys(list)) assert.equal(await page.locator(`section[data-class="${number}"]`).evaluate((box) => box.style.getPropertyValue("--h")), String(hue));
    // Only a dotted line tells a class that isn't built from one that is. What is being built next is nobody's business.
    assert.deepEqual(await boxes.evaluateAll((all) => all.filter((box) => getComputedStyle(box).borderTopStyle !== "dotted").map((box) => box.dataset.class)), ["101"]);
    assert.equal(await page.locator("section.class > details > summary").evaluateAll((all) => all.filter((bar) => getComputedStyle(bar).backgroundColor === "rgba(0, 0, 0, 0)").length), 0);
    assert.equal(await page.getByText(/built next/i).count(), 0);
    await page.getByRole("heading", { name: "201 Object-Oriented Design" }).click();
    await page.getByText(classes[201][1]).waitFor();
    assert.equal(await page.locator(".matrix, .map").count(), 0);
    assert.equal(await page.getByRole("link", { name: "View as a grid" }).getAttribute("href"), "/matrix/");
    // One card below the other, each described in two lines at most. The book folds up, and the way to the matrix is there.
    const tops = await page.locator(".chapter").evaluateAll((all) => all.map((box) => box.getBoundingClientRect().top));
    assert.ok(tops.every((top, i) => i === 0 || top > tops[i - 1]), "the chapters are stacked");
    for (const lines of await page.locator(".what").evaluateAll((all) => all.map((p) => p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight)))) assert.ok(lines < 2.1, `${lines} lines`);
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
    await save({ E1: { "explain-1": true } });
    await leadsTo("Continue: The editor", /^\/lessons\/e1\//);
    // A game that was started comes before the lessons that were skipped.
    await save({ "rock-paper-scissors": { draw: true } });
    await leadsTo("Continue: Rock, paper, scissors", /^\/lessons\/rock-paper-scissors\/$/);
    // Its book is behind the learner now, also with lessons left in it.
    await save({ "milestone:rock-paper-scissors": { done: true } });
    await leadsTo(`Continue: ${programming101.chapters.flatMap(topicsOf).find(({ id }) => id === "D1").title}`, /^\/lessons\/d1\/$/);
    assert.equal(await states(), `1 completed, 2 current, 3 open, ${later}`);
    await page.getByText("Software Development Fundamentals: 1 of 6 chapters completed").waitFor();
    await chapter(2).getByText("You are here").waitFor();
    assert.equal(await chapter(2).getByRole("link").first().getAttribute("href"), "/lessons/d1/");
    await chapter(1).getByText("✓ Completed").waitFor();
    await shot("home-progress-page");
    const marks = () => chapter(1).locator('[data-status="completed"]').evaluateAll((all) => all.map((row) => row.textContent.trim()));
    assert.deepEqual(await marks(), ["Milestone Rock, paper, scissors"]);
    assert.equal(await chapter(1).getByRole("link", { name: "Rock, paper, scissors" }).getAttribute("href"), "/lessons/rock-paper-scissors/");
    await save({ "milestone:guess-the-word": { done: true } });
    assert.equal(await states(), `1 completed, 2 completed, 3 current, ${later}`);
    await save({ "milestone:guess-the-number": { done: true }, "milestone:battleship": { done: true } });
    await page.locator("#up-to-date:visible, #go:visible").first().waitFor();
    assert.deepEqual(errors, []);
  },
  async "every book in its folder has all of its lessons, and a page that isn't linked"() {
    const { page, errors, go } = await open();
    const home = await readFile("dist/index.html", "utf8");
    const ids = [];
    for (const { folder, lessons, project } of books) {
      const files = project.files.flatMap((entry) => entry.files ?? [entry]);
      ids.push(...files.map(({ id }) => id));
      assert.deepEqual(files.flatMap(({ path }) => path ?? []).sort(), lessons, `course/${folder}`);
      assert.ok(!home.includes(`/book/${folder}`), `course/${folder} is not linked until it is approved`);
      await go(`/book/${folder}`);
      await page.getByRole("navigation", { name: "Files" }).getByRole("heading", { name: project.title }).waitFor();
      await page.locator("section:visible h1").waitFor();
    }
    // Progress is saved under the id.
    assert.equal(new Set(ids).size, ids.length, "no id is used by two books");
    assert.deepEqual(errors, []);
  },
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
    assert.ok(addresses.includes("/matrix/"));
    for (const path of addresses) assert.equal((await fetch(base + path)).status, 200, path);
    assert.match(home, /<title>Jacquard Academy: Free/);
    assert.equal((await fetch(`${base}/art/share.png`)).status, 200);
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
const waiting = Object.entries(parts);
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
