import { lessons, programming101, projects, topicsOf } from "@jacquard-engine/lessons";
import type { LessonProgress } from "@engine/progress";
import { lessonPath } from "../lib/books";
import { previewing } from "./preview";
import { hasStarted, nextUp, stepPath } from "./next-up";

/** Puts a link where the page has only a name, or only a new address on a link that is there. */
function link(place: Element, href: string): void {
  const old = place.querySelector("a, .name")!;
  if (old instanceof HTMLAnchorElement) return void (old.href = href);
  old.replaceWith(Object.assign(document.createElement("a"), { href, textContent: old.textContent }));
}

/**
 * Shows which chapters are completed, and which one the learner is in. Here the milestones decide that in a preview too:
 * it shows what a visitor would see, although every chapter can be opened.
 */
export function showChapters(progress: LessonProgress): void {
  const { title, chapters } = programming101;
  const reached = chapters.findIndex(({ milestone }) => !progress.isMilestoneDone(milestone.id));
  const completed = reached < 0 ? chapters.length : reached;
  for (const [i, chapter] of chapters.entries()) {
    const box = document.querySelector<HTMLElement>(`[data-chapter="${chapter.id}"]`)!;
    const state = i < completed ? "completed" : i === completed ? "current" : "locked";
    box.dataset.state = state;
    if (state === "current") box.setAttribute("aria-current", "step");
    else box.removeAttribute("aria-current");
    box.querySelector(".where")!.textContent =
      state === "completed" ? "✓ Completed"
      : state === "current" ? (hasStarted(progress) ? "You are here" : "")
      : "🔒 Locked";

    const begin = box.querySelector<HTMLAnchorElement>(".begin")!;
    const start = state === "current" ? nextUp(progress) : undefined;
    begin.hidden = !start;
    if (start) begin.href = start.href;
    begin.textContent = `${hasStarted(progress) ? "Continue" : "Start"} chapter ${chapter.id}`;

    if (state === "locked" && !previewing) continue;
    // The title leads to the learner's next lesson in the chapter. The others are listed next to it there.
    const written = topicsOf(chapter).map(({ id }) => id).filter((id) => lessons[id]);
    const next = written.find((id) => progress.status(id) === "in progress") ?? written.find((id) => progress.status(id) !== "completed") ?? written[0];
    if (next) link(box.querySelector("h3")!, stepPath(progress, next));
    const { id: game } = chapter.milestone;
    const row = box.querySelector<HTMLElement>(".milestone")!;
    if (!projects[game]) continue; // It isn't written yet, or not released.
    row.dataset.status = progress.status(game);
    link(row, lessonPath(game));
  }
  const count = document.getElementById("chapters-done")!;
  count.textContent = `${title}: ${completed} of ${chapters.length} chapters completed`;
  count.hidden = !hasStarted(progress);
}
