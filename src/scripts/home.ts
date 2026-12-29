import { course, lessons } from "@jacquard-engine/lessons";
import { Device } from "@engine/device";
import { LessonProgress } from "@engine/progress";
import { groupPath } from "../lib/groups";

const device = await Device.open();
const progress = await LessonProgress.open(device.progress());
for (const { id, topics } of course) {
  const card = document.querySelector<HTMLAnchorElement>(`[data-group="${id}"]`)!;
  const done = topics.filter((topic) => progress.status(topic.id) === "completed").length;
  card.querySelector("progress")!.value = done;
  card.querySelector(".done-count")!.textContent = `${done} of ${topics.length}`;
  // A locked card keeps its title, says what opens it, and leads to the list of what is in it.
  const milestone = progress.lockedBy(id);
  if (milestone) {
    card.classList.add("locked");
    card.querySelector(".meter")!.textContent = `🔒 Opens when you complete ${milestone.title}`;
  }
  // Straight to the learner's next step. The first one is the top of the lesson.
  const next = progress.suggested(id);
  const step = next && progress.nextStep(lessons[next.id]!);
  card.href = next ? `/lessons/${next.id.toLowerCase()}/${step && step !== "explain" ? `#${step}` : ""}` : groupPath(id);
}
for (const card of document.querySelectorAll<HTMLElement>("[data-milestone]")) {
  if (!progress.isMilestoneDone(card.dataset.milestone!)) continue;
  card.querySelector(".foot")?.remove();
  card.append(Object.assign(document.createElement("span"), { className: "done", textContent: "✓ Completed" }));
}
document.getElementById("unsaved")!.hidden = device.lasting;
// Coming back with the Back button may show a stored copy of the page.
addEventListener("pageshow", (event) => event.persisted && location.reload());
