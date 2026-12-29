import { course, lessons } from "@jacquard-engine/lessons";
import { Device } from "@engine/device";
import { LessonProgress } from "@engine/progress";
import { chapterPath } from "../lib/chapters";

const device = await Device.open();
const progress = await LessonProgress.open(device.progress());

function show(): void {
  for (const { id, parts } of course) {
    const chapter = document.querySelector<HTMLElement>(`[data-chapter="${id}"]`)!;
    const milestone = progress.lockedBy(id);
    chapter.classList.toggle("locked", milestone !== undefined);
    if (milestone) chapter.querySelector(".lock strong")!.textContent = milestone.title;
    chapter.querySelectorAll<HTMLAnchorElement>(".lessons .card").forEach((card, i) => {
      const { topics } = parts[i]!;
      const percent = progress.percentOf(topics);
      card.querySelector("progress")!.value = percent;
      card.querySelector(".percent")!.textContent = `${percent}%`;
      if (milestone) {
        card.removeAttribute("href");
        return;
      }
      // Straight to the learner's next step. The first one is the top of the lesson.
      const open = topics.map(({ id: topic }) => topic).filter((topic) => lessons[topic] && progress.status(topic) !== "completed");
      const next = open.find((topic) => progress.status(topic) === "in progress") ?? open[0];
      const step = next && progress.nextStep(lessons[next]!);
      card.href = next ? `/lessons/${next.toLowerCase()}/${step && step !== "explain" ? `#${step}` : ""}` : chapterPath(id);
    });
  }
  for (const card of document.querySelectorAll<HTMLElement>("[data-milestone]")) {
    if (!progress.isMilestoneDone(card.dataset.milestone!) || card.querySelector(".done")) continue;
    card.querySelector(".foot")?.remove();
    card.append(Object.assign(document.createElement("span"), { className: "done", textContent: "✓ Completed" }));
  }
}

show();
document.getElementById("unsaved")!.hidden = device.lasting;
// Only in a local draft, for looking at chapters whose milestone can't be played yet.
document.getElementById("unlock")?.addEventListener("click", () => {
  for (const { milestone } of course) progress.completeMilestone(milestone.id);
  show();
});
// Coming back with the Back button may show a stored copy of the page.
addEventListener("pageshow", (event) => event.persisted && location.reload());
