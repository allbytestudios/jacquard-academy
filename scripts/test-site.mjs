// Tries the built site in Microsoft Edge, under the same content security policy as the live one.
// Usage: npm test (after npm run build). Screenshots go to the folder in SHOTS, if set.
import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { pathToFileURL } from "node:url";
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
const released = /RELEASED = true/.test(await readFile("src/lib/release.ts", "utf8"));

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
  async "home shows the curriculum and progress"() {
    const { page, errors, shot, go, fits } = await open();
    await go("/");
    await page.locator('[data-book="1"] .percent', { hasText: "0%" }).waitFor();
    // Each milestone comes below the lessons before it. Types and functions have a card each.
    const cards = await page.locator(".card").evaluateAll((all) => all.map((card) => (card.dataset.milestone ? "game" : "lessons")).join(" "));
    assert.equal(cards, "lessons game lessons game lessons lessons game lessons game");
    // Nothing is locked: every card of lessons leads somewhere, also for a new visitor, and no page says otherwise.
    assert.equal(await page.locator(".lessons a.card:not([href])").count(), 0);
    const soon = await page.locator(".lessons .foot", { hasText: "Coming soon" }).evaluateAll((all) => all.map((foot) => foot.closest("[data-book]").dataset.book));
    assert.deepEqual(soon, ["3", "3", "4"], "only chapters without released lessons are coming soon");
    assert.equal(await page.getByText(/🔒|locked|to continue/i).filter({ visible: true }).count(), 0);
    // The new version stays out of sight, unless it is out.
    if (!released) assert.equal(await page.locator(".next:visible").count(), 0);
    await shot("home");
    await page.setViewportSize({ width: 375, height: 800 });
    await fits("home");
    await shot("home-phone");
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
    await page.locator('[data-book="1"] .done').waitFor();
    await page.locator('[data-book="2"] .lessons a').click();
    await page.locator(".jq-page").waitFor();
    assert.equal(await page.title(), "Text · Jacquard Academy");
    await go("/lessons/d2/");
    await page.locator(".jq-page").waitFor();
    assert.equal(await page.title(), "Lists · Jacquard Academy");
    await shot("lesson", false);

    // The program runs under the site's security policy, and can't reach the page.
    const total = task("Add them up");
    await write(total, "console.log(typeof document, typeof localStorage, self.origin);");
    await run();
    await says(total, "undefined undefined null");

    // Predictions may be written loosely. Then the program is changed, and checked.
    const queue = task("Changing a list");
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
    const href = await page.locator('[data-book="2"] .lessons a').getAttribute("href");
    assert.match(href, /^\/lessons\/d2\//);
    await go("/lessons/d2/#use");
    await page.waitForFunction(() => {
      const heading = [...document.querySelectorAll(".jq-page h2")].find((h2) => h2.textContent.trim().startsWith("Use it"));
      const { top } = heading?.getBoundingClientRect() ?? { top: -1 };
      return top >= 0 && top < 300;
    });

    // Passing the final test completes the lesson, which must show on its card.
    const { dir } = JSON.parse(await readFile("src/engine.json", "utf8"));
    const { lists } = await import(pathToFileURL(join(dir, "packages/lessons/src/texts/d2-lists.ts")));
    for (const [i, [item]] of lists.test.entries()) {
      const box = task(`Problem ${i + 1}`);
      if (item.kind === "choice") await box.locator(".jq-option").nth(item.options.findIndex(({ best }) => best)).click();
      else if (item.kind === "write") { await write(box, item.solution); await run(); }
      else { await box.locator("textarea").fill(item.output.join(" ")); await run(); }
      await says(box, "Right.");
    }
    await page.getByText("Lists is complete!").waitFor();
    const [folder] = /\d+%/.exec(await page.locator(".jq-folder", { hasText: "Intro to data" }).textContent());
    assert.notEqual(folder, "0%");
    await page.setViewportSize({ width: 375, height: 800 });
    await fits("lesson");
    await shot("lesson-phone", false);
    await go("/");
    // The card and the notebook's folder must show the same number.
    await page.locator('[data-book="2"] .percent', { hasText: folder }).waitFor();
    assert.equal(await page.locator('[data-book="2"] progress').evaluate((bar) => `${bar.value}%`), folder);
    await shot("home-progress", false);
    await go("/course/2/");
    await page.locator('.status[data-status="completed"]').waitFor();
    await shot("book", false);
    assert.deepEqual(errors, []);
  },
  async "the first milestone can be built and played, and leads to the next book"() {
    const { page, errors, go } = await open();
    await go("/");
    await page.locator('[data-milestone="rock-paper-scissors"]').click();
    await page.locator(".jq-page").waitFor();
    assert.equal(await page.title(), "Rock, paper, scissors · Jacquard Academy");
    const { dir } = JSON.parse(await readFile("src/engine.json", "utf8"));
    const { rockPaperScissors } = await import(pathToFileURL(join(dir, "packages/lessons/src/texts/rock-paper-scissors.ts")));
    await buildAndPlay(page, rockPaperScissors.steps, ["rock"]);
    await go("/");
    await page.locator('[data-book="1"] .done').waitFor();
    assert.match(await page.locator("#go").getAttribute("href"), /^\/lessons\/d1\//, "the next book is suggested");
    assert.deepEqual(errors, []);
  },
  async "the new milestones can be built and played with the preview on"() {
    const { page, errors, shot, go } = await open();
    const { dir } = JSON.parse(await readFile("src/engine.json", "utf8"));
    const text = (name) => pathToFileURL(join(dir, `packages/lessons/src/texts/${name}.ts`));
    if (!(await stat(text("rock-paper-scissors-new")).catch(() => false))) return; // it is out
    const { rockPaperScissorsNew } = await import(text("rock-paper-scissors-new"));
    const { guessTheWord } = await import(text("guess-the-word"));
    await go("/lessons/rock-paper-scissors/?preview=on");
    await buildAndPlay(page, rockPaperScissorsNew.steps, ["rock"]);
    assert.match(await page.locator(".jq-table-stars").allTextContents().then((all) => all.join(" ")), /\*\*\*/, "the winner has a star for each point");
    await shot("preview-played-rock-paper-scissors", false);
    await go("/lessons/guess-the-word/");
    await buildAndPlay(page, guessTheWord.steps, [..."etaoinshrdlucmfwypvbgkjqxz"]);
    await shot("preview-played-guess-the-word", false);
    assert.deepEqual(errors, []);
  },
  async "Guess the number can be built and played with the preview on"() {
    const { page, errors, shot, go } = await open();
    const { dir } = JSON.parse(await readFile("src/engine.json", "utf8"));
    const { guessTheNumber } = await import(pathToFileURL(join(dir, "packages/lessons/src/texts/guess-the-number.ts")));
    await go("/lessons/guess-the-number/?preview=on");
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
    await shot("preview-played-guess-the-number", false);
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
      await go("/?preview=on");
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
  async "the grid of all classes comes out with the new version"() {
    const { page, errors, shot, go, fits } = await open({ viewport: { width: 1500, height: 900 } });
    const matrix = page.locator(".matrix");
    await go("/matrix/");
    assert.equal(await matrix.isVisible(), released);
    assert.equal(await page.getByText("This page isn’t ready yet.").isVisible(), !released);
    if (!released) await go("/matrix/?preview=on");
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
    await go("/matrix/?preview=off");
    assert.equal(await matrix.isVisible(), released);
    assert.deepEqual(errors, []);
  },
  async "unreleased lessons only show with the preview on"() {
    const { page, errors, shot, go, fits } = await open();
    const { dir } = JSON.parse(await readFile("src/engine.json", "utf8"));
    const { draftIds } = await import(pathToFileURL(join(dir, "packages/lessons/src/drafts.ts")));
    const { course } = await import(pathToFileURL(join(dir, "packages/lessons/src/course.ts")));
    if (draftIds.length === 0) return;
    const pathOf = (id) => `/lessons/${id.toLowerCase()}/`;
    const bookOf = (id) => course.find((book) => [...book.chapters.flatMap(({ topics }) => topics), book.milestone].some((topic) => topic.id === id)).id;
    for (const id of draftIds) {
      await go(pathOf(id));
      await page.getByText("This lesson isn’t released yet.").waitFor();
      assert.equal(await page.locator(".jq-page").count(), 0);
      assert.equal(await page.locator('meta[name="robots"]').getAttribute("content"), "noindex");
      await go(`/course/${bookOf(id)}/`);
      assert.equal(await page.locator(`a[href="${pathOf(id)}"]`).count(), 0, `${id} has no link`);
    }
    await go("/?preview=on");
    await page.locator(".draft:visible", { hasText: "Preview:" }).waitFor();
    await shot("preview-home");
    // Any chapter can be opened.
    await page.locator('[data-chapter="3"] h3 a').click();
    await page.locator(".jq-page").waitFor();
    for (const id of draftIds) {
      await go(`/course/${bookOf(id)}/`);
      await shot(`preview-book-${bookOf(id)}`);
      await page.locator(`a[href="${pathOf(id)}"]`).click();
      await page.locator(".jq-page").waitFor();
      await shot(`preview-${id}`, false);
    }
    await page.setViewportSize({ width: 375, height: 800 });
    await fits("a previewed lesson");
    await page.getByRole("link", { name: "Turn off" }).click();
    await page.getByText("This lesson isn’t released yet.").waitFor();
    await go("/");
    await page.locator(".book").first().waitFor();
    assert.equal(await page.locator(".draft:visible", { hasText: "Preview:" }).count(), 0);
    assert.deepEqual(errors, []);
  },
  async "a new version of a lesson only shows with the preview on"() {
    const { page, errors, shot, go } = await open();
    const { dir } = JSON.parse(await readFile("src/engine.json", "utf8"));
    if (!(await stat(join(dir, "packages/lessons/src/texts/e1-the-editor-new.ts")).catch(() => false))) return; // it is out
    const added = page.locator(".jq-page").getByText("Now make it yours.");
    await go("/lessons/e1/");
    await page.locator(".jq-page .cm-editor").first().waitFor();
    assert.equal(await added.count(), 0);
    await go("/lessons/e1/?preview=on");
    await added.waitFor();
    const { y, height } = await page.locator(".jq-page .cm-editor").first().boundingBox();
    assert.ok(y > 0 && y + height < 850, "the first program is in view");
    await shot("preview-E1", false);
    await go("/lessons/e1/?preview=off");
    await page.locator(".jq-page .cm-editor").first().waitFor();
    assert.equal(await added.count(), 0);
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
  async "the new version shows only where it was asked for, and leads to the next step"() {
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
    await go("/?preview=on");
    assert.equal(new URL(page.url()).search, released ? "?preview=on" : "");
    await leadsTo("Start the first lesson", /^\/lessons\/e1\/$/);
    assert.equal(await page.locator(".now:visible").count(), 0);
    const states = () => page.locator(".chapter").evaluateAll((all) => all.map((box) => `${box.dataset.chapter} ${box.dataset.state}`).join(", "));
    const chapter = (number) => page.locator(`[data-chapter="${number}"]`);
    assert.equal(await states(), "1 current, 2 open, 3 open, 4 soon, 5 soon, 6 soon");
    await chapter(1).getByText("Start here").waitFor();
    // Anywhere in a card leads to its lesson, and anywhere in the milestone to the game, also further on.
    for (const [part, address] of [[".learn", "/lessons/d1/"], [".milestone", "/lessons/guess-the-word/"]]) {
      const { width, height } = await chapter(2).locator(part).boundingBox();
      await chapter(2).locator(part).click({ position: { x: width - 8, y: height - 8 } });
      await page.waitForURL(base + address);
      await go("/");
    }
    assert.equal(await chapter(4).getByRole("link").count(), 0);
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
    await shot("next-home");
    await page.setViewportSize({ width: 375, height: 800 });
    await fits("the new home");
    await go("/about/");
    await fits("the new About page");
    assert.ok(await page.locator(".scroll").evaluate((box) => box.scrollWidth <= box.clientWidth), "the table fits");
    await shot("next-about-narrow");
    await go("/");
    await page.setViewportSize({ width: 1280, height: 850 });
    await page.getByRole("button", { name: "Switch between light and dark" }).click();
    await shot("next-home-dark");
    // It stays on for the other pages.
    await go("/about/");
    if (!released) await page.locator(".draft.next").waitFor();
    await page.getByRole("heading", { name: "Learn to code the way professionals do." }).waitFor();
    await page.getByRole("heading", { name: "Big problems, small pieces" }).waitFor();
    assert.equal(await page.getByRole("heading", { level: 1 }).count(), 1);
    await shot("next-about");
    await go("/");
    await save({ E1: { "explain-1": true } });
    await leadsTo("Continue: The editor", /^\/lessons\/e1\//);
    // A game that was started comes before the lessons that were skipped.
    await save({ "rock-paper-scissors": { draw: true } });
    await leadsTo("Continue: Rock, paper, scissors", /^\/lessons\/rock-paper-scissors\/$/);
    // Its book is behind the learner now, also with lessons left in it.
    await save({ "milestone:rock-paper-scissors": { done: true } });
    const { dir } = JSON.parse(await readFile("src/engine.json", "utf8"));
    const { programming101, topicsOf } = await import(pathToFileURL(join(dir, "packages/lessons/src/course.ts")));
    await leadsTo(`Continue: ${programming101.chapters.flatMap(topicsOf).find(({ id }) => id === "D1").title}`, /^\/lessons\/d1\/$/);
    assert.equal(await states(), "1 completed, 2 current, 3 open, 4 soon, 5 soon, 6 soon");
    await page.getByText("Software Development Fundamentals: 1 of 6 chapters completed").waitFor();
    await chapter(2).getByText("You are here").waitFor();
    assert.equal(await chapter(2).getByRole("link").first().getAttribute("href"), "/lessons/d1/");
    await chapter(1).getByText("✓ Completed").waitFor();
    await shot("next-home-progress");
    const marks = () => chapter(1).locator('[data-status="completed"]').evaluateAll((all) => all.map((row) => row.textContent.trim()));
    assert.deepEqual(await marks(), ["Milestone Rock, paper, scissors"]);
    assert.equal(await chapter(1).getByRole("link", { name: "Rock, paper, scissors" }).getAttribute("href"), "/lessons/rock-paper-scissors/");
    await save({ "milestone:guess-the-word": { done: true } });
    assert.equal(await states(), "1 completed, 2 completed, 3 current, 4 soon, 5 soon, 6 soon");
    await save({ "milestone:guess-the-number": { done: true }, "milestone:battleship": { done: true } });
    await page.locator("#up-to-date:visible, #go:visible").first().waitFor();
    if (!released) {
      await page.getByRole("link", { name: "Back to the public version" }).click();
      await page.locator(".now").first().waitFor();
      assert.equal(await page.locator(".next:visible").count(), 0);
      await page.reload();
      assert.equal(await page.locator(".next:visible").count(), 0);
    }
    assert.deepEqual(errors, []);
  },
  async "search engines get the pages once the new version is out"() {
    const home = await readFile("dist/index.html", "utf8");
    assert.match(await readFile("dist/robots.txt", "utf8"), /^User-agent: \*\nAllow: \/\n/);
    assert.equal(home.includes('rel="canonical"'), released);
    const map = await fetch(`${base}/sitemap.xml`);
    assert.equal(map.status, released ? 200 : 404);
    if (!released) return;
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
    await page.getByRole("heading", { name: released ? "Learn to code the way professionals do." : "Is this course for you?" }).waitFor();
    assert.equal(await page.getByRole("heading", { name: "Big problems, small pieces" }).count(), released ? 1 : 0);
    await shot("about");
    await go("/privacy/");
    await page.getByRole("heading", { name: "Privacy" }).waitFor();
    await go("/nope/");
    await page.getByRole("heading", { name: "This page doesn’t exist" }).waitFor();
  },
};

// A few at a time: with all of them at once, pages load too slowly on a busy computer.
const waiting = Object.entries(parts);
let failed = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let part = waiting.shift(); part; part = waiting.shift()) {
    const [name, run] = part;
    try { await run(); console.log(`ok    ${name}`); } catch (error) { failed++; console.log(`FAIL  ${name}\n${error.stack}`); }
  }
}));
await browser.close();
server.close();
process.exitCode = failed ? 1 : 0;
