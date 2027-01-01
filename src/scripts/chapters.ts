import { classes, course } from "../lib/course";
import type { Learner } from "./learner";
import { hasStarted, isDone, nextUp } from "./next-up";

/** Puts a link where the page has only a name, or only a new address on a link that is there. */
function link(place: Element, href: string): void {
  const old = place.querySelector("a, .name")!;
  if (old instanceof HTMLAnchorElement) return void (old.href = href);
  old.replaceWith(Object.assign(document.createElement("a"), { href, textContent: old.textContent }));
}

/**
 * Shows how far the learner is in each chapter. Nothing is locked, so everything that is written gets its link. The one
 * to go on with is where the button at the top leads.
 */
export function showChapters(learner: Learner): void {
  const { progress } = learner;
  const started = hasStarted(learner);
  const here = nextUp(learner)?.chapter;
  for (const chapter of course) {
    const box = document.querySelector<HTMLElement>(`[data-chapter="${chapter.id}"]`)!;
    const { topics, milestone } = chapter;
    const done = isDone(learner, chapter);
    const written = topics.filter(({ ready }) => ready);
    const state = done ? "completed" : written.length === 0 ? "soon" : chapter === here ? "current" : "open";
    box.dataset.state = state;
    if (state === "current") box.setAttribute("aria-current", "step");
    else box.removeAttribute("aria-current");

    const percent = learner.percentOf(topics);
    const lessonsDone = written.filter(({ id }) => learner.status(id) === "completed").length;
    const far = `${lessonsDone} of ${topics.length} lessons completed`;
    box.querySelector(".where")!.textContent =
      state === "completed" ? "✓ Completed"
      : state === "soon" ? "Coming soon"
      : state === "current" ? (started ? `You are here · ${far}` : "Start here")
      : percent > 0 ? far
      : written.length < topics.length ? `${written.length} of ${topics.length} lessons ready` : "Not started";
    const bar = box.querySelector<HTMLElement>(".bar")!;
    bar.hidden = state === "completed" || percent === 0;
    bar.querySelector("i")!.style.width = `${percent}%`;

    // To the learner's next lesson in the chapter. The others are listed next to it there.
    const next = learner.next(topics) ?? written[0];
    if (next) link(box.querySelector("h3")!, next.href);
    if (!milestone) continue;
    const row = box.querySelector<HTMLElement>(".milestone")!;
    row.dataset.status = progress.status(milestone.id);
    if (milestone.href) link(row, milestone.href);
    else if (!done) {
      row.dataset.status = "soon"; // It isn't written yet.
      row.querySelector(".kind")!.textContent = "Milestone · Coming soon";
    }
  }
  // Of the class they are in, or the last one when nothing is left to do.
  const { title, chapters } = classes.find(({ chapters }) => here && chapters.includes(here)) ?? classes.at(-1)!;
  const completed = chapters.filter((chapter) => isDone(learner, chapter)).length;
  const count = document.getElementById("chapters-done")!;
  count.textContent = `${title}: ${completed} of ${chapters.length} chapters completed`;
  count.hidden = !started;
}
