import { course, lessons, type Topic } from "../lib/lessons";
import { Device } from "@engine/device";
import { withEarlier } from "@engine/earlier";
import { LessonProgress, type TopicStatus } from "@engine/progress";
import { browserStore } from "@lasse-engine/notebook/src/store";
import type { NotebookFacts } from "../lib/notebooks";
import { lessonPath, notebookPath } from "../lib/books";

/** The page has them from NotebookFacts.astro. */
const facts: Record<string, NotebookFacts> = JSON.parse(document.getElementById("notebook-facts")!.textContent!);

/** Where a link to a file such as `D2-arrays.jnote` goes: to the older lesson while there is no such file yet. */
export const filePath = (file: string) => {
  const id = Object.keys(facts).find((id) => facts[id]!.file === file);
  return id === undefined ? lessonPath(file.split("-")[0]!) : notebookPath(id);
};

/** Where a notebook keeps what someone does, going on from what they did in the older lesson. */
export const notebookStore = async (device: Device) =>
  withEarlier(await browserStore(device.person?.id), device.progress(), Object.fromEntries(Object.entries(facts).map(([id, { versions }]) => [id, versions])));

/** How far someone is, in the older lessons and the notebooks together. */
export class Learner {
  private constructor(readonly device: Device, readonly progress: LessonProgress, private readonly notebooks: Record<string, { passed: number; total: number; percent: number; status: TopicStatus }>) {}

  static async open(): Promise<Learner> {
    const device = await Device.open();
    const store = await notebookStore(device);
    const notebooks = Object.fromEntries(await Promise.all(Object.entries(facts).map(async ([id, { tests }]) => {
      const saved = await store.load(id);
      const passed = tests.filter((key) => saved?.passed.includes(key)).length;
      const started = passed > 0 || Object.keys(saved?.programs ?? {}).length > 0;
      return [id, { passed, total: tests.length, percent: Math.floor((100 * passed) / tests.length), status: passed === tests.length ? "completed" : started ? "in progress" : "not started" }] as const;
    })));
    return new Learner(device, await LessonProgress.open(device.progress()), notebooks);
  }

  isNotebook(id: string): boolean {
    return facts[id]?.shown === true;
  }

  isWritten(id: string): boolean {
    return this.isNotebook(id) || lessons[id] !== undefined;
  }

  status(id: string): TopicStatus {
    return this.isNotebook(id) ? this.notebooks[id]!.status : this.progress.status(id);
  }

  percent(id: string): number {
    return this.isNotebook(id) ? this.notebooks[id]!.percent : this.progress.percent(id);
  }

  /** Of a notebook, also when an older lesson is still in its place. */
  notebook(id: string): { percent: number; status: TopicStatus } {
    return this.notebooks[id]!;
  }

  /** For the book in one frame: the tests of each notebook, and the milestones. */
  done(): Record<string, { passed: number; total: number }> {
    const games = course.map(({ milestone: { id } }) => [id, { passed: this.progress.isMilestoneDone(id) ? 1 : 0, total: 1 }]);
    return { ...Object.fromEntries(games), ...this.notebooks };
  }

  percentOf(topics: Topic[]): number {
    return Math.floor(topics.reduce((sum, { id }) => sum + this.percent(id), 0) / topics.length);
  }

  /** What to go on with: a lesson that was started, or else the first that isn't completed. */
  next(topics: Topic[]): Topic | undefined {
    const open = topics.filter(({ id }) => this.isWritten(id) && this.status(id) !== "completed");
    return open.find(({ id }) => this.status(id) === "in progress") ?? open[0];
  }

  /** The page of a lesson, at the first step that isn't done. The very first step is the top of the page. */
  pathTo(id: string): string {
    if (this.isNotebook(id)) return notebookPath(id);
    const step = lessons[id] && this.progress.nextStep(lessons[id]);
    return `${lessonPath(id)}${step && step !== "explain" ? `#${step}` : ""}`;
  }
}
