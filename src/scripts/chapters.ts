import { lessons, projects } from "@jacquard-engine/lessons";
import type { LessonProgress } from "@engine/progress";
import { lessonPath } from "../lib/books";
import { BOOK, outline } from "../lib/outline";
import { hasStarted, stepPath } from "./next-up";

const LABELS = { "not started": "Not started", completed: "Completed" };

/** Puts a link where the page has only a name, or only a new address on a link that is there. */
function link(place: Element, href: string): void {
  const old = place.querySelector("a, .name, h4")!;
  if (old instanceof HTMLAnchorElement) return void (old.href = href);
  const added = Object.assign(document.createElement("a"), { href, textContent: old.textContent });
  if (old.matches("h4")) old.replaceChildren(added);
  else old.replaceWith(added);
}

/**
 * Shows which chapters are completed, which one the learner is in, and what opens the rest. Here the milestones decide
 * that in a preview too: it shows what a visitor would see, although the lessons of every chapter can be opened.
 */
export function showChapters(progress: LessonProgress): void {
  const isDone = ({ milestone }: (typeof outline)[number]) => milestone !== undefined && progress.isMilestoneDone(milestone.id);
  const reached = outline.findIndex((chapter) => !isDone(chapter));
  const completed = reached < 0 ? outline.length : reached;
  for (const [i, chapter] of outline.entries()) {
    const box = document.querySelector<HTMLElement>(`[data-chapter="${chapter.number}"]`)!;
    const state = i < completed ? "completed" : i === completed ? "current" : "locked";
    box.dataset.state = state;
    if (state === "current") box.setAttribute("aria-current", "step");
    else box.removeAttribute("aria-current");
    box.querySelector("details")!.open = state === "current";
    box.querySelector(".where")!.textContent =
      state === "completed" ? "✓ Completed"
      : state === "current" ? (hasStarted(progress) ? "You are here" : "Start here")
      : "🔒 Locked";

    const { milestone } = chapter;
    const playable = milestone !== undefined && projects[milestone.id] !== undefined;
    const play = box.querySelector<HTMLAnchorElement>(".play");
    if (play && playable) play.href = lessonPath(milestone.id);
    if (play) play.hidden = state !== "completed" || !playable;

    const percents = chapter.lessons.map(({ id }) => (id ? progress.percent(id) : 0));
    const percent = Math.floor(percents.reduce((sum, one) => sum + one, 0) / percents.length);
    box.querySelector("progress")!.value = percent;
    box.querySelector(".percent")!.textContent = `${percent}%`;

    for (const row of box.querySelectorAll<HTMLElement>("[data-lesson], [data-game]")) {
      const id = (row.dataset.lesson ?? row.dataset.game)!;
      if (!lessons[id] && !projects[id]) continue; // It isn't written yet, or not released.
      const status = progress.status(id);
      const label = row.querySelector<HTMLElement>(".how-far")!;
      label.dataset.status = status;
      label.textContent = status === "in progress" ? `${progress.percent(id)}%` : LABELS[status];
      link(row, lessons[id] ? stepPath(progress, id) : lessonPath(id));
    }
  }
  const count = document.getElementById("chapters-done")!;
  count.textContent = `${BOOK}: ${completed} of ${outline.length} chapters completed`;
  count.hidden = !hasStarted(progress);
}
