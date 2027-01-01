import { lessonPath } from "../lib/books";
import { course, title, type Chapter } from "../lib/course";
import type { Learner } from "./learner";
import { hasStarted } from "./next-up";

/** Puts a link where the page has only a name, or only a new address on a link that is there. */
function link(place: Element, href: string): void {
  const old = place.querySelector("a, .name")!;
  if (old instanceof HTMLAnchorElement) return void (old.href = href);
  old.replaceWith(Object.assign(document.createElement("a"), { href, textContent: old.textContent }));
}

/**
 * Shows how far the learner is in each chapter. Nothing is locked, so everything that is written gets its link. The one
 * to go on with is the first whose milestone isn't completed.
 */
export function showChapters(learner: Learner): void {
  const { progress } = learner;
  const started = hasStarted(learner);
  const isDone = ({ milestone }: Chapter) => progress.isMilestoneDone(milestone.id);
  const here = course.find((chapter) => !isDone(chapter));
  for (const chapter of course) {
    const box = document.querySelector<HTMLElement>(`[data-chapter="${chapter.id}"]`)!;
    const { topics, milestone: { id: game, href } } = chapter;
    const written = topics.filter(({ ready }) => ready).map(({ id }) => id);
    const state = isDone(chapter) ? "completed" : written.length === 0 ? "soon" : chapter === here ? "current" : "open";
    box.dataset.state = state;
    if (state === "current") box.setAttribute("aria-current", "step");
    else box.removeAttribute("aria-current");

    const percent = learner.percentOf(topics);
    const lessonsDone = written.filter((id) => learner.status(id) === "completed").length;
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
    const next = learner.next(topics)?.id ?? written[0];
    if (next) link(box.querySelector("h3")!, lessonPath(next));
    const row = box.querySelector<HTMLElement>(".milestone")!;
    row.dataset.status = progress.status(game);
    if (href) link(row, href);
    else if (!isDone(chapter)) {
      row.dataset.status = "soon"; // It isn't written yet.
      row.querySelector(".kind")!.textContent = "Milestone · Coming soon";
    }
  }
  const completed = course.filter(isDone).length;
  const count = document.getElementById("chapters-done")!;
  count.textContent = `${title}: ${completed} of ${course.length} chapters completed`;
  count.hidden = !started;
}
