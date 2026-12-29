// Tries the built site in Microsoft Edge, under the same content security policy as the live one.
// Usage: npm test (after npm run build). Screenshots go to the folder in SHOTS, if set.
import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join } from "node:path";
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
    await page.locator("[data-group]", { hasText: "0 of 5" }).waitFor();
    await shot("home");
    await page.setViewportSize({ width: 375, height: 800 });
    await fits("home");
    await shot("home-phone");
    assert.deepEqual(errors, []);
  },
  async "a lesson runs code and remembers progress"() {
    const { page, errors, shot, go, fits } = await open();
    await go("/");
    await page.locator('[data-group="1.1"]').click();
    const editor = page.locator("#explain .editor").first();
    const write = async (box, code) => {
      await box.locator(".cm-content").click();
      await page.keyboard.press("ControlOrMeta+A");
      await page.keyboard.insertText(code);
    };
    // Every word and sign can be explained.
    await editor.getByRole("button", { name: "Guide" }).click();
    await editor.getByRole("heading", { name: "In this program" }).waitFor();
    await shot("guide", false);
    await page.keyboard.press("Escape");
    await write(editor, 'console.log("hello", 1 + 1);\nconsole.log(typeof document, typeof localStorage);');
    await editor.getByRole("button", { name: "Run" }).click();
    await editor.getByText("hello 2").waitFor();
    assert.match(await editor.locator(".out").textContent(), /undefined undefined/, "learner code must not reach the page");
    await editor.getByText("In [1]:").waitFor();
    await editor.getByText("Out [1]:").waitFor();
    // Shift+Enter runs a cell and goes to the next one.
    await editor.locator(".cm-content").click();
    await page.keyboard.press("Shift+Enter");
    await editor.getByText("In [2]:").waitFor();
    assert.ok(await page.locator("#explain .editor").nth(1).locator(".cm-content").evaluate((node) => node === document.activeElement));
    await write(editor, "while (true) {}");
    await editor.getByRole("button", { name: "Run" }).click();
    await editor.locator(".out", { hasNotText: "hello 2" }).waitFor();
    await page.getByRole("button", { name: "I have read this" }).click();
    await page.locator("#status", { hasText: "In progress" }).waitFor();
    const example = page.locator("#examples .task").first();
    assert.equal(await example.getByRole("button", { name: "Run" }).count(), 0, "predict before running");
    await example.locator("textarea").fill("no idea");
    await example.getByRole("button", { name: "Check my prediction" }).click();
    await example.getByText("Not quite.").waitFor();
    await example.getByRole("button", { name: "Run" }).waitFor();
    // After predicting, the program must be changed to print 8, still using its list and loop.
    const goal = page.locator("#examples .task", { hasText: "Going through a list" });
    await goal.locator("textarea").fill("2");
    await goal.getByRole("button", { name: "Check my prediction" }).click();
    const program = goal.locator(".editor").last();
    const original = (await program.locator(".cm-line").allTextContents()).join("\n");
    const tryChange = async (code, verdict) => {
      await write(program, code);
      await goal.getByRole("button", { name: "Check my change" }).click();
      await goal.locator('[role="status"]').getByText(verdict, { exact: true }).waitFor();
    };
    await tryChange("console.log(8);", "Not yet.");
    assert.equal(await goal.getByText("One way to do it").count(), 0);
    await shot("change-rejected");
    await tryChange(original.replace("let warm = 0", "let warm = 6"), "Right.");
    await goal.getByText("One way to do it").waitFor();
    const loose = page.locator("#examples .task", { hasText: "Changing a list" });
    await loose.locator("textarea").fill("Dev, Ben, Cleo");
    await loose.getByRole("button", { name: "Check my prediction" }).click();
    await loose.getByText("Right.").waitFor();
    assert.equal(await loose.locator("textarea").first().inputValue(), '["Dev", "Ben", "Cleo"]');
    await loose.getByText("written the way JavaScript prints it").waitFor();
    const task = page.locator("#use .task").first();
    await task.getByRole("button", { name: "Check" }).click();
    await task.getByText("Not yet.").waitFor();
    await shot("lesson");
    await page.setViewportSize({ width: 375, height: 800 });
    await fits("lesson");
    await shot("lesson-phone");
    await go("/");
    // The card leads to the first step that isn't finished, and that step must be in view.
    await page.locator('[data-group="1.1"][href="/lessons/d2/#examples"]').click();
    await page.locator("#examples .task").first().waitFor();
    await page.waitForFunction(() => Math.abs(document.querySelector("#examples").getBoundingClientRect().top) < 200);
    await page.getByText("All topics in 1.1").click();
    await page.locator('[data-topic="D2"] .status[data-status="in progress"]').waitFor();
    await go("/");
    // "I know this already" completes the topic, which must show on its card.
    await page.locator('[data-group="1.1"]').click();
    await page.getByRole("button", { name: "I know this already" }).click();
    await go("/");
    await page.locator("[data-group]", { hasText: "1 of 5" }).waitFor();
    assert.equal(await page.locator('[data-group="1.1"] progress').evaluate((bar) => bar.value), 1);
    await shot("home-progress", false);
    // Nothing left to do in the group, so its card opens the overview.
    await page.locator('[data-group="1.1"]').click();
    await page.waitForURL("**/course/1-1/");
    await page.locator('.status[data-status="completed"]').waitFor();
    await shot("group", false);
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
    await page.getByRole("heading", { name: "There is no page here" }).waitFor();
  },
};

const results = await Promise.all(Object.entries(parts).map(async ([name, run]) => {
  try { await run(); console.log(`ok    ${name}`); return true; } catch (error) { console.log(`FAIL  ${name}\n${error.stack}`); return false; }
}));
await browser.close();
server.close();
process.exitCode = results.every(Boolean) ? 0 : 1;
