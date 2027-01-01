/**
 * Adds to the site's daily totals: how many browsers came, how many started or finished each lesson, how many minutes
 * each lesson was used, and how many sessions lasted a minute, five minutes and so on.
 * What was counted before is kept in this browser, and only "one more" is sent: never a name, a number for this browser
 * or an answer. The privacy page says so, so change both together.
 */
import type { Learner } from "./learner";

const KEY = "academy:counted";
type Step = "started" | "finished";
interface Counted {
  day?: string; month?: string; learned?: string; lessons: Record<string, Step>;
  /** The session in lessons: its last counted minute, and how many it has. */
  session?: { at: number; minutes: number };
}
/** A session that reaches these minutes counts once for each. They are also in `CountFunction` in infra/site.yaml. */
const LENGTHS = [1, 5, 15, 30, 60];
const MINUTE = 60_000;

/** Undefined when the browser keeps nothing: then every page would look like a new visitor, so nothing is counted. */
function read(): { counted: Counted | undefined } | undefined {
  try {
    localStorage.setItem(`${KEY}:try`, "1");
    localStorage.removeItem(`${KEY}:try`);
    const saved = localStorage.getItem(KEY);
    return { counted: saved ? JSON.parse(saved) : undefined };
  } catch { return undefined; }
}

/** What is new since the last time, and what to remember. `steps` is how far this browser is, if the page knows. */
export function news(before: Counted | undefined, steps: Record<string, Step> | undefined, today: string): { events: string[]; after: Counted } {
  const after: Counted = { ...before, lessons: { ...before?.lessons } };
  const events: string[] = [];
  const month = today.slice(0, 7);
  if (before?.day !== today) events.push("visitor");
  if (before?.month !== month) events.push("monthly");
  if (!before) events.push("new");
  Object.assign(after, { day: today, month });
  let learned = false;
  for (const [id, step] of Object.entries(steps ?? {})) {
    const old = after.lessons[id];
    if (old === step || old === "finished") continue;
    after.lessons[id] = step;
    learned = true;
    if (!old) events.push(`started.${id.toLowerCase()}`);
    if (step === "finished") events.push(`finished.${id.toLowerCase()}`);
  }
  if (learned && after.learned !== today) {
    after.learned = today;
    events.push("learner");
  }
  return { events, after };
}

/** One more minute in a lesson. Half an hour without any starts a new session. */
export function minute(before: Counted | undefined, lesson: string, now: number): { events: string[]; after: Counted } {
  const last = before?.session;
  const after: Counted = { lessons: {}, ...before };
  // Another tab has just counted this minute.
  if (last && now - last.at < 0.8 * MINUTE) return { events: [], after };
  const minutes = last && now - last.at < 30 * MINUTE ? last.minutes + 1 : 1;
  after.session = { at: now, minutes };
  return { events: [`minute.${lesson}`, ...(LENGTHS.includes(minutes) ? [`session.${minutes}`] : [])], after };
}

/** The lesson or milestone on the screen, from its address, in small letters. */
export function lessonAt(path: string, hash: string): string | undefined {
  const id = path.startsWith("/book/") ? hash.slice(1).split("/")[0] : /^\/(?:lessons|notebooks|games)\/([^/]+)\/$/.exec(path)?.[1];
  return id && /^[a-z0-9-]{1,40}$/i.test(id) ? id.toLowerCase() : undefined;
}

function send(events: string[]): void {
  for (let i = 0; i < events.length; i += 20) void fetch(`/count/${events.slice(i, i + 20).join("/")}`, { keepalive: true, credentials: "omit", referrerPolicy: "no-referrer" }).catch(() => {});
}

function countMinute(): void {
  const lesson = lessonAt(location.pathname, location.hash), kept = lesson ? read() : undefined;
  if (!lesson || !kept) return;
  const { events, after } = minute(kept.counted, lesson, Date.now());
  if (events.length === 0) return;
  localStorage.setItem(KEY, JSON.stringify(after));
  send(events);
}

const stepsOf = (learner: Learner): Record<string, Step> => Object.fromEntries(Object.keys(learner.done()).flatMap((id) => {
  const status = learner.status(id);
  return status === "not started" ? [] : [[id, status === "completed" ? "finished" : "started"]];
}));

async function count(): Promise<void> {
  // Only the pages that show progress have what Learner needs.
  const learner = document.getElementById("notebook-facts") ? await (await import("./learner")).Learner.open() : undefined;
  // From here to the end without waiting, so that two tabs don't count the same thing twice.
  const kept = read();
  if (!kept) return;
  const { events, after } = news(kept.counted, learner && stepsOf(learner), new Date().toISOString().slice(0, 10));
  if (events.length === 0) return;
  localStorage.setItem(KEY, JSON.stringify(after));
  send(events);
}

// Not for drafts, tests and other automatic visitors, nor for people whose browser asks not to be counted.
const asksNot = navigator.doNotTrack === "1" || (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
if (location.hostname === "jacquardacademy.com" && !navigator.webdriver && !asksNot) {
  const safely = () => void count().catch(() => {});
  safely();
  // A minute counts if the page is in view and someone used it lately. A running game is a frame, which keeps its keys to itself.
  let used = Date.now();
  for (const event of ["pointerdown", "pointermove", "keydown", "wheel", "scroll"]) addEventListener(event, () => (used = Date.now()), { capture: true, passive: true });
  setInterval(() => {
    if (document.visibilityState !== "visible") return;
    safely();
    const patience = document.activeElement instanceof HTMLIFrameElement ? 15 : 5;
    if (Date.now() - used < patience * MINUTE) try { countMinute(); } catch { /* The lesson goes on without it. */ }
  }, MINUTE);
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && safely());
}
