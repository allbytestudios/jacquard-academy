import { course, lessons } from "@jacquard-engine/lessons";
import { Device, NOBODY } from "@engine/device";
import { LessonProgress, type TopicStatus } from "@engine/progress";

const at = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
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
  const ready = course.flatMap(({ topics }) => topics).filter(({ id }) => lessons[id]);
  const done = ready.filter(({ id }) => progress.status(id) === "completed").length;
  const who = device.person ? `${device.person.name}: ` : "";
  at("count").textContent = done > 0 || who ? `${who}${done} ${done === 1 ? "lesson" : "lessons"} completed` : "Free, in your browser, with no account";
  const next = progress.suggested();
  const link = at<HTMLAnchorElement>("next");
  const target = next ?? ready[0];
  link.hidden = !target;
  if (target) {
    link.href = `/lessons/${target.id.toLowerCase()}/`;
    link.textContent = !next ? `Look at ${target.title} again` : `${progress.status(next.id) === "in progress" ? "Continue" : "Start"} with ${next.title}`;
  }
  at("unsaved").hidden = device.lasting;

  const person = at<HTMLSelectElement>("person");
  person.replaceChildren(...[{ id: NOBODY, name: "No name" }, ...device.people].map(({ id, name }) => new Option(name, id)));
  person.value = device.person?.id ?? NOBODY;
  at("remove").hidden = !device.person;
  at("keep-row").hidden = Boolean(device.person) || ready.every(({ id }) => progress.status(id) === "not started");
  if (device.people.length > 0) at<HTMLDetailsElement>("people").open = true;
}

at<HTMLSelectElement>("person").addEventListener("change", (event) => {
  device.choose((event.target as HTMLSelectElement).value);
  void show();
});
at("add").addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = at<HTMLInputElement>("name");
  const keep = at<HTMLInputElement>("keep");
  if (name.value.trim() === "") return;
  await device.add(name.value.trim(), { keep: !at("keep-row").hidden && keep.checked });
  name.value = "";
  keep.checked = false;
  await show();
});
at("remove").addEventListener("click", async () => {
  const { person } = device;
  if (!person || !confirm(`Remove ${person.name}? Their progress and changed code on this device are deleted for good.`)) return;
  await device.remove(person.id);
  await show();
});
await show();
// Coming back with the Back button may show a stored copy of the page.
addEventListener("pageshow", (event) => event.persisted && location.reload());
