import type { LessonProgress } from "@engine/progress";
import { lessonPath, notebookPath } from "../lib/books";
import { lessons, programming101, projects, topicsOf, type Book } from "../lib/lessons";
import { hasStarted, stepPath } from "./next-up";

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
export function showChapters(progress: LessonProgress): void {
  const { chapters } = programming101;
  const started = hasStarted(progress);
  const isDone = ({ milestone }: Book) => progress.isMilestoneDone(milestone.id);
  const here = chapters.find((chapter) => !isDone(chapter));
  for (const chapter of chapters) {
    const box = document.querySelector<HTMLElement>(`[data-chapter="${chapter.id}"]`)!;
    const topics = topicsOf(chapter);
    const written = topics.map(({ id }) => id).filter((id) => lessons[id]);
    // Lessons that are only in the new notebook. Their progress isn't part of `progress` yet.
    const fresh = box.dataset.notebooks!.split(" ").filter((id) => id && !lessons[id]);
    const state = isDone(chapter) ? "completed" : written.length + fresh.length === 0 ? "soon" : chapter === here ? "current" : "open";
    box.dataset.state = state;
    if (state === "current") box.setAttribute("aria-current", "step");
    else box.removeAttribute("aria-current");

    const percent = progress.percentOf(topics);
    const lessonsDone = written.filter((id) => progress.status(id) === "completed").length;
    const far = `${lessonsDone} of ${topics.length} lessons completed`;
    box.querySelector(".where")!.textContent =
      state === "completed" ? "✓ Completed"
      : state === "soon" ? "Coming soon"
      : written.length === 0 ? `New: ${fresh.length} of ${topics.length} lessons`
      : state === "current" ? (started ? `You are here · ${far}` : "Start here")
      : percent > 0 ? far : "Not started";
    const bar = box.querySelector<HTMLElement>(".bar")!;
    bar.hidden = state === "completed" || percent === 0;
    bar.querySelector("i")!.style.width = `${percent}%`;

    // To the learner's next lesson in the chapter. The others are listed next to it there.
    const next = written.find((id) => progress.status(id) === "in progress") ?? written.find((id) => progress.status(id) !== "completed") ?? written[0];
    if (next) link(box.querySelector("h3")!, stepPath(progress, next));
    else if (fresh[0]) link(box.querySelector("h3")!, notebookPath(fresh[0]));
    const { id: game } = chapter.milestone;
    const row = box.querySelector<HTMLElement>(".milestone")!;
    row.dataset.status = progress.status(game);
    if (projects[game]) link(row, lessonPath(game));
    else if (!isDone(chapter)) {
      row.dataset.status = "soon"; // It isn't written yet.
      row.querySelector(".kind")!.textContent = "Milestone · Coming soon";
    }
  }
  const completed = chapters.filter(isDone).length;
  const count = document.getElementById("chapters-done")!;
  count.textContent = `${document.querySelector("[data-class='101'] .title")!.textContent}: ${completed} of ${chapters.length} chapters completed`;
  count.hidden = !started;
}
