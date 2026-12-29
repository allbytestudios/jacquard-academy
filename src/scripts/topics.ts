import type { LessonProgress, TopicStatus } from "@engine/progress";

const LABELS: Record<TopicStatus, string> = { "not started": "Not started", "in progress": "In progress", completed: "Completed" };

/** Fills in the status of every topic listed on the page. */
export function showTopics(progress: LessonProgress): void {
  for (const row of document.querySelectorAll<HTMLElement>("[data-topic]")) {
    const status = progress.status(row.dataset.topic!);
    const label = row.querySelector<HTMLElement>(".status")!;
    label.textContent = LABELS[status];
    label.dataset.status = status;
  }
}
