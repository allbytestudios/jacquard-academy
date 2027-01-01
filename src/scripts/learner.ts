import { course, type Topic } from "../lib/course";
import { Device } from "@engine/device";
import { withEarlier } from "@engine/earlier";
import { LessonProgress, type TopicStatus } from "@engine/progress";
import { browserStore } from "@lasse-engine/notebook/src/store";
import type { NotebookFacts } from "../lib/notebooks";
import { lessonPath, notebookPath } from "../lib/books";

/** The page has them from NotebookFacts.astro. */
const facts: Record<string, NotebookFacts> = JSON.parse(document.getElementById("notebook-facts")!.textContent!);

/** The page of a file such as `D2-arrays.jnote`, which links in lessons lead to. Undefined if there is no such lesson. */
export const filePath = (file: string) => {
  const id = Object.keys(facts).find((id) => facts[id]!.file === file);
  return id === undefined ? undefined : notebookPath(id);
};

/** Where a notebook keeps what someone does, going on from what they did in the older lesson. */
export const notebookStore = async (device: Device) =>
  withEarlier(await browserStore(device.person?.id), device.progress(), Object.fromEntries(Object.entries(facts).map(([id, { versions }]) => [id, versions])));

/** How far someone is in the lessons and the games. What they did before the lessons were notebooks counts too. */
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

  /** Of a lesson or a milestone. */
  status(id: string): TopicStatus {
    return this.notebooks[id]?.status ?? this.progress.status(id);
  }

  /** A milestone is a game from the engine's lessons, or a notebook in a project. */
  isMilestoneDone(id: string): boolean {
    return this.notebooks[id] ? this.status(id) === "completed" : this.progress.isMilestoneDone(id);
  }

  percent(id: string): number {
    return this.notebooks[id]?.percent ?? 0;
  }

  /** For the book in one frame: the tests of each notebook, and the milestones. */
  done(): Record<string, { passed: number; total: number }> {
    const games = course.flatMap(({ milestone }) => milestone ? [[milestone.id, { passed: this.isMilestoneDone(milestone.id) ? 1 : 0, total: 1 }]] : []);
    return { ...Object.fromEntries(games), ...this.notebooks };
  }

  percentOf(topics: Topic[]): number {
    return Math.floor(topics.reduce((sum, { id }) => sum + this.percent(id), 0) / topics.length);
  }

  /** What to go on with: a lesson that was started, or else the first that isn't completed. */
  next(topics: Topic[]): Topic | undefined {
    const open = topics.filter(({ id, ready }) => ready && this.status(id) !== "completed");
    return open.find(({ id }) => this.status(id) === "in progress") ?? open[0];
  }
}
