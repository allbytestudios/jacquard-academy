/** The lessons in `course/`, for making their pages. Not for the browser: it has every text in it. */
import { readNotebook } from "@jacquard-engine/notebook/src/file";
import { Session } from "@jacquard-engine/notebook/src/session";
import { lessons } from "./lessons";

const texts = import.meta.glob<string>("../../course/*.jnote", { query: "?raw", import: "default", eager: true });

export const notebooks = await Promise.all(Object.entries(texts).map(async ([path, source]) => {
  const { notebook, mistakes } = readNotebook(source);
  const file = path.split("/").at(-1)!;
  if (!notebook || mistakes.length > 0) throw new Error(`${file} can't be read: ${JSON.stringify(mistakes)}`);
  const { id, title, goal, released } = notebook.about;
  const tests = (await Session.open(notebook)).items.filter(({ counts }) => counts).map(({ key }) => key);
  return { file, source, id, title, goal, released, tests };
}));

/** What the browser needs to know about each of them to show how far someone is: see src/scripts/learner.ts. */
export interface NotebookFacts {
  /** The names of the tests that count. */
  tests: string[];
  /** It is what the site links to. Until it is released, an older lesson with the same id stays in its place. */
  shown: boolean;
  /** The test problems of the older lesson that stood in for each other. */
  versions: string[][];
}
export const facts: Record<string, NotebookFacts> = Object.fromEntries(notebooks.map(({ id, tests, released }) =>
  [id, { tests, shown: released || !lessons[id], versions: lessons[id]?.test.map((group) => group.map((task) => task.id)) ?? [] }]));
