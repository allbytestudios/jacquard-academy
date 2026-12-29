// Tries the built site in Microsoft Edge, under the same content security policy as the live one.
// Usage: npm test (after npm run build). Screenshots go to the folder in SHOTS, if set.
import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

const policy = /"content-security-policy"\] = \{ value: "([^"]+)"/.exec(await readFile("infra/site.yaml", "utf8"))[1];
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".otf": "font/otf", ".json": "application/json", ".txt": "text/plain" };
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
  const fits = async (where) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${where} is wider than the screen`);
  return { page, errors, shot, go, fits };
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
    // Everything after the first milestone is locked until that is completed.
    assert.deepEqual(await page.locator(".locked").evaluateAll((all) => all.map((book) => book.dataset.book)), ["2", "3", "4"]);
    assert.equal(await page.locator(".locked .lock:visible", { hasText: "Complete Rock, paper, scissors to continue" }).count(), 3);
    assert.equal(await page.locator(".locked a[href]").count(), 0);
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
    // As if the first milestone was completed, so that the lists lesson is open.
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
    await page.getByText("Lists is completed.").waitFor();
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
    // Nothing left to do in the chapter, so its card opens the overview.
    await page.locator('[data-book="2"] .lessons a').click();
    await page.waitForURL("**/course/2/");
    await page.locator('.status[data-status="completed"]').waitFor();
    await shot("book", false);
    assert.deepEqual(errors, []);
  },
  async "the first milestone can be built and played, and opens the next book"() {
    const { page, errors, go } = await open();
    const section = (title) => page.locator("section", { has: page.getByRole("heading", { name: new RegExp(`^${title}`), level: 2 }) }).last();
    await go("/");
    await page.locator('[data-milestone="rock-paper-scissors"]').click();
    await page.locator(".jq-page").waitFor();
    assert.equal(await page.title(), "Rock, paper, scissors · Jacquard Academy");
    const { dir } = JSON.parse(await readFile("src/engine.json", "utf8"));
    const { rockPaperScissors } = await import(pathToFileURL(join(dir, "packages/lessons/src/texts/rock-paper-scissors.ts")));
    for (const [i, { solution }] of rockPaperScissors.steps.entries()) {
      const step = section(`Step ${i + 1}`);
      await step.locator(".cm-content").last().click();
      await page.keyboard.press("ControlOrMeta+A");
      await page.keyboard.insertText(solution);
      await page.keyboard.press("ControlOrMeta+Enter");
      await step.getByRole("heading", { name: /Cleared/ }).waitFor();
    }
    await page.getByTitle("Play with your own program").click();
    const rock = section("Play").getByRole("button", { name: "rock", exact: true });
    const over = section("Play").getByText("The game is over.");
    for (let round = 0; round < 60 && !(await over.isVisible()); round++) {
      if (await rock.isEnabled()) await rock.click();
      await page.waitForTimeout(100);
    }
    assert.ok(await over.isVisible(), "the game must end");
    await go("/");
    await page.locator('[data-book="1"] .done').waitFor();
    assert.deepEqual(await page.locator(".locked").evaluateAll((all) => all.map((book) => book.dataset.book)), ["3", "4"]);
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
  async "dark, privacy and not found"() {
    const { page, shot, go } = await open({ colorScheme: "dark" });
    await go("/");
    await shot("home-dark", false);
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "About" }).click();
    await page.getByRole("heading", { name: "Is this course for you?" }).waitFor();
    await shot("about");
    await go("/privacy/");
    await page.getByRole("heading", { name: "Privacy" }).waitFor();
    await go("/nope/");
    await page.getByRole("heading", { name: "This page doesn’t exist" }).waitFor();
  },
};

const results = await Promise.all(Object.entries(parts).map(async ([name, run]) => {
  try { await run(); console.log(`ok    ${name}`); return true; } catch (error) { console.log(`FAIL  ${name}\n${error.stack}`); return false; }
}));
await browser.close();
server.close();
process.exitCode = results.every(Boolean) ? 0 : 1;
