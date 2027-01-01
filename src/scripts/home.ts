import { course } from "../lib/course";
import { showChapters } from "./chapters";
import { Learner } from "./learner";
import { hasStarted, nextUp } from "./next-up";

const learner = await Learner.open();
const { device, progress } = learner;

function show(): void {
  showChapters(learner);
  const next = nextUp(learner);
  const go = document.querySelector<HTMLAnchorElement>("#go")!;
  if (next) go.href = next.href;
  if (next && hasStarted(learner)) go.textContent = `Continue: ${next.title}`;
  go.hidden = !next;
  document.getElementById("up-to-date")!.hidden = next !== undefined;
}

show();
document.getElementById("unsaved")!.hidden = device.lasting;
// Only in a local draft, for looking at the page of someone who has finished everything.
const complete = document.getElementById("complete");
const milestones = course.flatMap(({ milestone }) => milestone ?? []);
const allDone = () => milestones.every((milestone) => progress.isMilestoneDone(milestone.id));
const label = () => { if (complete) complete.textContent = `Draft only: ${allDone() ? "forget" : "complete"} every milestone`; };
complete?.addEventListener("click", () => {
  const done = allDone();
  for (const milestone of milestones) done ? progress.forgetMilestone(milestone.id) : progress.completeMilestone(milestone.id);
  show();
  label();
});
label();
// Coming back with the Back button may show a stored copy of the page.
addEventListener("pageshow", (event) => event.persisted && location.reload());
