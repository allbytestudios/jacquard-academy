/** What each lesson and milestone is called, for the owner's totals: see src/scripts/count.ts. */
import { classes } from "../lib/course";
import { notebooks } from "../lib/notebooks";

export const GET = () => new Response(JSON.stringify({
  ...Object.fromEntries(notebooks.map(({ id, title, book }) => [id, `${book} · ${title}`])),
  ...Object.fromEntries(classes.flatMap(({ number, chapters }) => chapters.flatMap(({ topics, milestone }) => [
    ...topics.filter(({ ready }) => ready).map(({ id, title, number: at }) => [id, `${number} · ${at} ${title}`]),
    ...(milestone?.href ? [[milestone.id, `${number} · Milestone: ${milestone.title}`]] : []),
  ]))),
}));
