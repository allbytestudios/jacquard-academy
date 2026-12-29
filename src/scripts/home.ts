import { course, lessons } from "@jacquard-engine/lessons";
import { Device } from "@engine/device";
import { LessonProgress, type TopicStatus } from "@engine/progress";

const LABELS: Record<TopicStatus, string> = { "not started": "Not started", "in progress": "In progress", completed: "Completed" };
const device = await Device.open();

async function show(): Promise<void> {
  const progress = await LessonProgress.open(device.progress());
  for (const row of document.querySelectorAll<HTMLElement>("[data-topic]")) {
    const lesson = lessons[row.dataset.topic!]!;
    const status = progress.status(lesson.id);
    const label = row.querySelector<HTMLElement>(".status")!;
    label.textContent = LABELS[status];
    label.dataset.status = status;
  }
  for (const { id, topics } of course) {
    const card = document.querySelector<HTMLElement>(`[data-group="${id}"]`)!;
    const done = topics.filter((topic) => progress.status(topic.id) === "completed").length;
    card.querySelector("progress")!.value = done;
    card.querySelector(".done-count")!.textContent = `${done} of ${topics.length} completed`;
  }
  document.getElementById("unsaved")!.hidden = device.lasting;
}

await show();
// Coming back with the Back button may show a stored copy of the page.
addEventListener("pageshow", (event) => event.persisted && location.reload());
