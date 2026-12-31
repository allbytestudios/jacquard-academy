import { previewing } from "./preview";
import { course, lessons } from "@jacquard-engine/lessons";
import { Device } from "@engine/device";
import { LessonProgress } from "@engine/progress";
import { bookPath } from "../lib/books";
import { showChapters } from "./chapters";
import { hasStarted, nextUp, stepPath } from "./next-up";

const device = await Device.open();
const progress = await LessonProgress.open(device.progress());

function show(): void {
  // With the preview on, `course` has the new chapters, which showChapters fills in. These cards are the older books.
  for (const { id, chapters } of previewing ? [] : course) {
    const book = document.querySelector<HTMLElement>(`[data-book="${id}"]`)!;
    book.querySelectorAll<HTMLAnchorElement>(".lessons .card").forEach((card, i) => {
      const { topics } = chapters[i]!;
      const bar = card.querySelector("progress");
      if (!bar) return; // Nothing in it is released yet: the card leads to the list of its topics.
      const percent = progress.percentOf(topics);
      bar.value = percent;
      card.querySelector(".percent")!.textContent = `${percent}%`;
      // Straight to the learner's next step. The first one is the top of the lesson.
      const open = topics.map(({ id: topic }) => topic).filter((topic) => lessons[topic] && progress.status(topic) !== "completed");
      const next = open.find((topic) => progress.status(topic) === "in progress") ?? open[0];
      card.href = next ? stepPath(progress, next) : bookPath(id);
    });
  }
  showChapters(progress);
  const next = nextUp(progress);
  const go = document.querySelector<HTMLAnchorElement>("#go")!;
  if (next) go.href = next.href;
  if (next && hasStarted(progress)) go.textContent = `Continue: ${next.title}`;
  go.hidden = !next;
  document.getElementById("up-to-date")!.hidden = next !== undefined;
  for (const card of document.querySelectorAll<HTMLElement>("[data-milestone]")) {
    const done = progress.isMilestoneDone(card.dataset.milestone!);
    card.querySelector<HTMLElement>(".done")!.hidden = !done;
    const foot = card.querySelector<HTMLElement>(".foot");
    // "Coming soon" goes away when a preview has the game.
    if (foot) foot.hidden = done || course.some(({ milestone }) => milestone.id === card.dataset.milestone && milestone.ready);
  }
}

show();
document.getElementById("unsaved")!.hidden = device.lasting;
// Only in a local draft, for looking at the page of someone who has finished everything.
const complete = document.getElementById("complete");
const allDone = () => course.every(({ milestone }) => progress.isMilestoneDone(milestone.id));
const label = () => { if (complete) complete.textContent = `Draft only: ${allDone() ? "forget" : "complete"} every milestone`; };
complete?.addEventListener("click", () => {
  const done = allDone();
  for (const { milestone } of course) done ? progress.forgetMilestone(milestone.id) : progress.completeMilestone(milestone.id);
  show();
  label();
});
label();
// Coming back with the Back button may show a stored copy of the page.
addEventListener("pageshow", (event) => event.persisted && location.reload());
