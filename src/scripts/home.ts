import { Device } from "@engine/device";
import { LessonProgress } from "@engine/progress";
import { course } from "../lib/lessons";
import { showChapters } from "./chapters";
import { hasStarted, nextUp } from "./next-up";

const device = await Device.open();
const progress = await LessonProgress.open(device.progress());

function show(): void {
  showChapters(progress);
  const next = nextUp(progress);
  const go = document.querySelector<HTMLAnchorElement>("#go")!;
  if (next) go.href = next.href;
  if (next && hasStarted(progress)) go.textContent = `Continue: ${next.title}`;
  go.hidden = !next;
  document.getElementById("up-to-date")!.hidden = next !== undefined;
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
