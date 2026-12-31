import type { TopicStatus } from "@engine/progress";

const LABELS: Record<TopicStatus, string> = { "not started": "Not started", "in progress": "In progress", completed: "Completed" };

/** Fills in the status of every topic listed on the page. */
export function showTopics(of: (id: string) => { status: TopicStatus; percent: number }): void {
  for (const row of document.querySelectorAll<HTMLElement>("[data-topic]")) {
    const { status, percent } = of(row.dataset.topic!);
    const label = row.querySelector<HTMLElement>(".status")!;
    label.textContent = status === "in progress" ? `${percent}%` : LABELS[status];
    label.dataset.status = status;
  }
}
