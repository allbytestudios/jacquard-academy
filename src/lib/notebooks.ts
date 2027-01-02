/** The lessons in `course/` and its folders, and those in `projects/`, for making their pages. Not for the browser: it has every text in it. */
import { readNotebook } from "@lasse-engine/notebook/src/file";
import { Session } from "@lasse-engine/notebook/src/session";
import { lessons } from "./lessons";

const texts = import.meta.glob<string>(["../../course/**/*.jnote", "../../projects/*/*/project/**/*.jnote"], { query: "?raw", import: "default", eager: true });

export const notebooks = await Promise.all(Object.entries(texts).map(async ([path, source]) => {
  const { notebook, mistakes } = readNotebook(source);
  const file = path.split("/").at(-1)!;
  if (!notebook || mistakes.length > 0) throw new Error(`${file} can't be read: ${JSON.stringify(mistakes)}`);
  const { id, title, goal } = notebook.about;
  const tests = (await Session.open(notebook)).items.filter(({ counts }) => counts).map(({ key }) => key);
  // The lessons of 101 are in course/ itself, and the others in a folder with the number of their class.
  const book = /\/(\d+)\//.exec(path)?.[1] ?? "101";
  // Such as "201/battle". These lessons need the files around them, so they have no page of their own.
  const project = /\/projects\/(\d+\/[^/]+)\//.exec(path)?.[1];
  return { file, source, id, title, goal, book, project, tests };
}));

// Progress is saved under the id, so two lessons can't share one, whatever book they are in.
for (const { id, file } of notebooks) if (notebooks.some((other) => other.id === id && other.file !== file)) throw new Error(`Two lessons have the id ${id}`);

/** The books: a project.json in a folder with the number of the class. The one in `course/` itself is 101. */
export const books = Object.entries(import.meta.glob<{ title: string }>("../../course/**/project.json", { import: "default", eager: true }))
  .map(([path, project]) => ({ number: /(\d+)\/project\.json$/.exec(path)?.[1] ?? "101", folder: path.slice("../../course/".length, -"project.json".length), project }));

/** False for a class with all of its lessons in projects. Its book has nothing to open, so its address leads to its first chapter. */
export const hasOwnLessons = (project: object) => JSON.stringify(project).includes('"path":');

/** The projects in `projects/`, by the number of their class and the name of their folder. */
export const projects = Object.entries(import.meta.glob<{ title: string }>("../../projects/*/*/project/project.json", { import: "default", eager: true }))
  .map(([path, project]) => {
    const [, number, name] = /(\d+)\/([^/]+)\/project\/project\.json$/.exec(path)!;
    return { number: number!, name: name!, project };
  });

/** What the browser needs to know about each of them to show how far someone is: see src/scripts/learner.ts. */
export interface NotebookFacts {
  /** Its name in its book, as links in lessons say it. A lesson in a project has none, because nothing else can link to it that way. */
  file?: string;
  /** The names of the tests that count. */
  tests: string[];
  /** The test problems of the older lesson that stood in for each other. */
  versions: string[][];
}
export const facts: Record<string, NotebookFacts> = Object.fromEntries(notebooks.map(({ id, file, project, tests }) =>
  [id, { ...(project === undefined && { file }), tests, versions: lessons[id]?.test.map((group) => group.map((task) => task.id)) ?? [] }]));
