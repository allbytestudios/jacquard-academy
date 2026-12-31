/** The lessons in `course/`, for making their pages. Not for the browser: it has every text in it. */
import { readNotebook } from "@jacquard-engine/notebook/src/file";

const texts = import.meta.glob<string>("../../course/*.jnote", { query: "?raw", import: "default", eager: true });

export const notebooks = Object.entries(texts).map(([path, source]) => {
  const { notebook, mistakes } = readNotebook(source);
  const file = path.split("/").at(-1)!;
  if (!notebook || mistakes.length > 0) throw new Error(`${file} can't be read: ${JSON.stringify(mistakes)}`);
  return { file, source, id: notebook.about.id, title: notebook.about.title, goal: notebook.about.goal };
});
