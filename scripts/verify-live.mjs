// Checks that a deploy really reached the public site. Only what a deploy can break; the site's own tests ran before it.
// Usage: SITE_URL=https://... SITE_COMMIT=<sha> node scripts/verify-live.mjs
import { setTimeout as wait } from "node:timers/promises";

const site = process.env.SITE_URL.replace(/\/$/, "");
const commit = process.env.SITE_COMMIT;
const engine = process.env.ENGINE_COMMIT;
const get = (path) => fetch(site + path, { redirect: "manual", signal: AbortSignal.timeout(15_000) });
const failures = [];
const check = (name, ok, detail = "") => { console.log(`${ok ? "ok   " : "FAIL "} ${name}${ok ? "" : ` ${detail}`}`); if (!ok) failures.push(name); };

let home, html = "";
for (let i = 0; i < 12; i++) {
  home = await get("/");
  html = await home.text();
  if (html.includes(`name="site-commit" content="${commit}"`)) break;
  await wait(5000);
}
check("the live page is this commit", html.includes(`name="site-commit" content="${commit}"`), /site-commit" content="([^"]*)/.exec(html)?.[1]);
check("the live page has this engine", html.includes(`name="engine-commit" content="${engine}"`));
check("pages are always revalidated", /max-age=0/.test(home.headers.get("cache-control") ?? ""));
for (const header of ["content-security-policy", "strict-transport-security", "x-content-type-options"]) check(header, home.headers.has(header));
check("the front page leads to the book", html.includes('href="/book/#'));
for (const path of ["/book/", "/notebooks/e1/", "/lessons/rock-paper-scissors/", "/games/tic-tac-toe/", "/privacy/"]) check(`${path} loads`, path && (await get(path)).status === 200);
const studio = await get(`/engine/${engine}/studio.js`);
check("the studio loads and is kept", studio.status === 200 && /immutable/.test(studio.headers.get("cache-control") ?? ""), studio.status);
check("a missing page is a real 404", (await get(`/missing-${Date.now()}/`)).status === 404);
if (failures.length > 0) process.exit(1);
